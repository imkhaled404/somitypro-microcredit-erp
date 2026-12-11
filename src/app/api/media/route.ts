import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureDbInitialized();
    const res = await query(
      'SELECT id, filename, mime_type, size_bytes, category, created_at FROM cms_media ORDER BY id DESC LIMIT 100'
    );
    const items = res.rows.map((r) => ({
      ...r,
      url: `/api/media/${r.id}`,
    }));
    return NextResponse.json({ items });
  } catch (err) {
    console.error('Media list error:', err);
    return NextResponse.json({ items: [] });
  }
}

export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'আপলোডের জন্য লগইন প্রয়োজন' }, { status: 401 });
    }
    await ensureDbInitialized();

    const contentType = req.headers.get('content-type') || '';
    let filename = 'upload.png';
    let mimeType = 'image/png';
    let base64Data = '';
    let sizeBytes = 0;
    let category = 'cms';

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      const file = form.get('file') as File | null;
      category = String(form.get('category') || 'cms');
      if (!file) {
        return NextResponse.json({ error: 'কোনো ফাইল নির্বাচন করা হয়নি' }, { status: 400 });
      }
      if (file.size > 4 * 1024 * 1024) {
        return NextResponse.json({ error: 'ফাইলের সাইজ ৪MB এর কম হতে হবে' }, { status: 400 });
      }
      const buffer = Buffer.from(await file.arrayBuffer());
      filename = file.name || 'image.png';
      mimeType = file.type || 'image/png';
      sizeBytes = buffer.length;
      base64Data = buffer.toString('base64');
    } else {
      const body = await req.json();
      filename = String(body.filename || 'upload.png');
      category = String(body.category || 'cms');
      const raw = String(body.dataUrl || body.dataBase64 || '');
      const match = raw.match(/^data:([^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      } else {
        mimeType = String(body.mimeType || 'image/png');
        base64Data = raw;
      }
      sizeBytes = Math.floor((base64Data.length * 3) / 4);
      if (sizeBytes > 4 * 1024 * 1024) {
        return NextResponse.json({ error: 'ফাইলের সাইজ ৪MB এর কম হতে হবে' }, { status: 400 });
      }
    }

    const ins = await query(
      `INSERT INTO cms_media (filename, mime_type, size_bytes, data_base64, category)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, filename, mime_type, size_bytes, category, created_at`,
      [filename, mimeType, sizeBytes, base64Data, category]
    );

    const row = ins.rows[0];
    return NextResponse.json({
      ok: true,
      item: { ...row, url: `/api/media/${row.id}` },
    });
  } catch (err) {
    console.error('Media upload error:', err);
    return NextResponse.json({ error: 'মিডিয়া আপলোড ব্যর্থ হয়েছে' }, { status: 500 });
  }
}
