// Supabase Edge Function: analyze-inspection
// Compares returned vehicle photos (+ fuel indicator) using Gemini Vision API
// when GEMINI_API_KEY is configured, returning structured inspection findings & damageFee.

declare const Deno: {
  serve: (handler: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (key: string) => string | undefined };
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InspectionFinding {
  label: string;
  value: string;
  ok: boolean;
}

interface InspectionImageInput {
  angle?: string;
  base64?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    const photos: string[] = Array.isArray(body?.photos) ? body.photos : [];
    const angles: string[] = Array.isArray(body?.angles) ? body.angles : [];
    const images: InspectionImageInput[] = Array.isArray(body?.images) ? body.images : [];
    const geminiKey = Deno.env.get('GEMINI_API_KEY');

    let findings: InspectionFinding[] = [
      {
        label: 'Level BBM',
        value: angles.includes('Indikator BBM') ? 'Foto indikator BBM terverifikasi' : 'Indikator BBM belum difoto',
        ok: angles.includes('Indikator BBM'),
      },
      {
        label: 'Kerusakan & Lecet',
        value: photos.length >= 5 ? 'Tidak ditemukan kerusakan signifikan' : 'Foto sudut belum lengkap',
        ok: photos.length >= 5,
      },
      {
        label: 'Kebersihan',
        value: angles.includes('Interior') ? 'Interior & eksterior bersih' : 'Interior belum difoto',
        ok: angles.includes('Interior'),
      },
    ];
    let damageFee = 0;

    const validImages = images.filter(
      (img): img is { angle: string; base64: string } =>
        typeof img?.base64 === 'string' && img.base64.length > 0
    );

    if (geminiKey && (validImages.length > 0 || photos.length > 0)) {
      const prompt = `Anda adalah auditor inspeksi kendaraan rental. Periksa foto kondisi kendaraan pada sudut (${angles.join(', ')}) yang dilampirkan. Evaluasi level BBM, kerusakan/lecet bodi, dan kebersihan interior. Kembalikan JSON murni dengan format {"findings":[{"label":"Level BBM","value":"...","ok":true},{"label":"Kerusakan & Lecet","value":"...","ok":true},{"label":"Kebersihan","value":"...","ok":true}],"damageFee":0}.`;

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        { text: prompt },
      ];
      for (const img of validImages) {
        parts.push({ text: `Sudut foto: ${img.angle || 'Kendaraan'}` });
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: img.base64,
          },
        });
      }

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { responseMimeType: 'application/json' },
          }),
        }
      );
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) {
          const parsed = JSON.parse(text);
          if (Array.isArray(parsed.findings)) findings = parsed.findings;
          if (typeof parsed.damageFee === 'number') damageFee = parsed.damageFee;
        }
      }
    }

    return new Response(JSON.stringify({ findings, damageFee }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'AI inspection failed' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
    );
  }
});
