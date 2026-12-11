import { NextResponse } from 'next/server';
import { query } from '@/lib/db';
import { ensureDbInitialized } from '@/lib/initDb';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await ensureDbInitialized();
    const { id } = await context.params;
    const numId = Number(id);
    if (!Number.isFinite(numId)) {
      return new NextResponse('Invalid media ID', { status: 400 });
    }
    const res = await query('SELECT mime_type, data_base64 FROM cms_media WHERE id = $1', [numId]);
    const row = res.rows[0];
    if (!row) {
      return new NextResponse('Not found', { status: 404 });
    }
    const buffer = Buffer.from(row.data_base64, 'base64');
    return new NextResponse(buffer, {
      status: 200,
      headers: {
        'Content-Type': row.mime_type || 'image/png',
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new NextResponse('Error serving media', { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'অনুমোদিত নয়' }, { status: 401 });
    }
    const { id } = await context.params;
    await query('DELETE FROM cms_media WHERE id = $1', [Number(id)]);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'ডিলিট ব্যর্থ হয়েছে' }, { status: 500 });
  }
}
