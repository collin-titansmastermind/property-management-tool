import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requirePermission } from '@/lib/auth/guards';
import { hasPropertyAccess } from '@/lib/auth/property-access';

type RouteContext = { params: Promise<{ propertyId: string }> };

// 5 MB limit expressed as max base64 string length.
// base64 encodes 3 bytes into 4 chars, so 5 MB ≈ 6,990,507 chars.
const MAX_BASE64_LENGTH = Math.ceil(5 * 1024 * 1024 * (4 / 3));

async function resolveCapExProjectId(propertyId: number): Promise<number | null> {
  const project = await db.capExProject.findUnique({
    where: { propertyId },
    select: { id: true },
  });
  return project?.id ?? null;
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('capex', 'read');

    const { propertyId } = await params;
    const pid = parseInt(propertyId, 10);

    if (isNaN(pid)) {
      return Response.json(
        { data: null, error: { message: 'Invalid propertyId' } },
        { status: 400 }
      );
    }

    if (!hasPropertyAccess(profile, pid)) {
      return Response.json(
        { data: null, error: { message: 'Access denied to this property' } },
        { status: 403 }
      );
    }

    const capExProjectId = await resolveCapExProjectId(pid);
    if (capExProjectId === null) {
      return Response.json(
        { data: null, error: { message: 'CapEx project not found for this property' } },
        { status: 404 }
      );
    }

    const photos = await db.capExPhoto.findMany({
      where: { capExProjectId },
      include: {
        uploadedByProfile: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return Response.json({ data: photos, error: null });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[GET /api/capex/[propertyId]/photos]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to fetch photos' } },
      { status: 500 }
    );
  }
}

/**
 * POST — Upload a photo.
 *
 * Accept multipart/form-data with:
 *   - file: the image file (we store the URL from an external CDN/storage after upload)
 *   - caption: optional text caption
 *   - url: if the file has already been uploaded to storage, provide the URL directly
 *
 * NOTE: Full file storage requires a separate CDN/Supabase Storage integration.
 * This handler accepts either a pre-uploaded URL or a base64 data URL for MVP.
 */
export async function POST(request: NextRequest, { params }: RouteContext) {
  try {
    const { profile } = await requirePermission('capex', 'edit');

    const { propertyId } = await params;
    const pid = parseInt(propertyId, 10);

    if (isNaN(pid)) {
      return Response.json(
        { data: null, error: { message: 'Invalid propertyId' } },
        { status: 400 }
      );
    }

    if (!hasPropertyAccess(profile, pid)) {
      return Response.json(
        { data: null, error: { message: 'Access denied to this property' } },
        { status: 403 }
      );
    }

    const contentType = request.headers.get('content-type') ?? '';
    let url: string | null = null;
    let caption: string | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      caption = (formData.get('caption') as string | null) ?? null;

      // If a direct URL is provided (e.g. after Supabase Storage upload on the client)
      const providedUrl = formData.get('url') as string | null;
      if (providedUrl) {
        url = providedUrl;
      } else {
        // For MVP: accept a file and convert to a data URL (not production-safe for large files)
        const file = formData.get('file') as File | null;
        if (!file) {
          return Response.json(
            { data: null, error: { message: 'Provide either a "file" or a "url" field' } },
            { status: 400 }
          );
        }
        const buffer = await file.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');
        url = `data:${file.type};base64,${base64}`;
      }
    } else {
      // Fall back to JSON body with a url field
      const body = await request.json();
      url = body.url ?? null;
      caption = body.caption ?? null;
    }

    if (!url) {
      return Response.json(
        { data: null, error: { message: 'Missing photo URL' } },
        { status: 400 }
      );
    }

    // Enforce 5 MB size limit for base64 data URLs stored in the database
    if (url.startsWith('data:') && url.length > MAX_BASE64_LENGTH) {
      return Response.json(
        { data: null, error: { message: 'Photo exceeds 5 MB size limit' } },
        { status: 413 }
      );
    }

    // Ensure CapEx project exists (create if not)
    let capExProjectId = await resolveCapExProjectId(pid);
    if (capExProjectId === null) {
      const project = await db.capExProject.create({
        data: { propertyId: pid },
        select: { id: true },
      });
      capExProjectId = project.id;
    }

    const photo = await db.capExPhoto.create({
      data: {
        capExProjectId,
        url,
        caption,
        uploadedBy: profile.id,
      },
      include: {
        uploadedByProfile: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    return Response.json({ data: photo, error: null }, { status: 201 });
  } catch (err) {
    if (err instanceof Response) return err;
    console.error('[POST /api/capex/[propertyId]/photos]', err);
    return Response.json(
      { data: null, error: { message: 'Failed to upload photo' } },
      { status: 500 }
    );
  }
}
