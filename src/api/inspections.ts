import { supabase } from '../lib/supabase';

export interface InspectionFinding {
  label: string;
  value: string;
  ok: boolean;
}

export interface InspectionImagePayload {
  angle: string;
  base64: string;
}

export async function analyzeInspection(payload: {
  orderId: string;
  photos: string[];
  angles: string[];
  images?: InspectionImagePayload[];
}): Promise<{ findings: InspectionFinding[]; damageFee: number; aiAvailable: boolean }> {
  try {
    const { data, error } = await supabase.functions.invoke('analyze-inspection', {
      body: payload,
    });
    if (!error && data && Array.isArray(data.findings)) {
      return {
        findings: data.findings as InspectionFinding[],
        damageFee: typeof data.damageFee === 'number' ? data.damageFee : 0,
        aiAvailable: true,
      };
    }
  } catch {
    // Edge Function belum tersedia; UI akan menampilkan checklist foto apa adanya.
  }

  return { findings: [], damageFee: 0, aiAvailable: false };
}

export async function saveInspection(payload: {
  orderId: string;
  photos: string[];
  findings: { label: string; value: string; ok: boolean }[];
  damageFee: number;
  approved: boolean;
  measuredSocPercent?: number | null;
  portableChargerPresent?: boolean | null;
}) {
  const existing = await supabase
    .from('inspections')
    .select('id')
    .eq('order_id', payload.orderId)
    .maybeSingle();

  const evFields: Record<string, unknown> = {};
  if (payload.measuredSocPercent !== undefined) {
    evFields.measured_soc_percent = payload.measuredSocPercent;
  }
  if (payload.portableChargerPresent !== undefined) {
    evFields.portable_charger_present = payload.portableChargerPresent;
  }

  if (existing.data?.id) {
    const { data, error } = await supabase
      .from('inspections')
      .update({
        photos: payload.photos,
        findings: payload.findings,
        damage_fee: payload.damageFee,
        approved: payload.approved,
        ...evFields,
      })
      .eq('id', existing.data.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await supabase
    .from('inspections')
    .insert({
      order_id: payload.orderId,
      photos: payload.photos,
      findings: payload.findings,
      damage_fee: payload.damageFee,
      approved: payload.approved,
      ...evFields,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  if (!data) throw new Error('Hasil inspeksi tidak berhasil disimpan');
  return data;
}

export async function fetchInspectionByOrderId(orderId: string): Promise<{
  id: string;
  photoUrls: string[];
  findings: InspectionFinding[];
  damageFee: number;
  approved: boolean;
} | null> {
  const { data, error } = await supabase
    .from('inspections')
    .select('*')
    .eq('order_id', orderId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error || !data) return null;

  const paths: string[] = Array.isArray(data.photos) ? data.photos : [];
  const signedUrls = await Promise.all(
    paths.map(async (path) => {
      if (path.startsWith('http')) return path;
      const { data: signed } = await supabase.storage
        .from('vehicle-photos')
        .createSignedUrl(path, 3600);
      return signed?.signedUrl ?? '';
    })
  );

  return {
    id: data.id,
    photoUrls: signedUrls.filter(Boolean),
    findings: Array.isArray(data.findings) ? (data.findings as unknown as InspectionFinding[]) : [],
    damageFee: Number(data.damage_fee ?? 0),
    approved: !!data.approved,
  };
}
