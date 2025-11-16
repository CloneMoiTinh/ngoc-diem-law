import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'

const cloudinaryCloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'diqymn1p5'
const cloudinaryApiKey = '388889341333667'
const cloudinaryApiSecret = 'W1ucRMNeoAZQDuQ5gKyY3inWQC4'

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get('file') as File

    console.log('[v0] Upload file:', file?.name, 'Size:', file?.size)

    if (!file) {
      return NextResponse.json({ error: 'Không tìm thấy tệp' }, { status: 400 })
    }

    const uploadFormData = new FormData()
    uploadFormData.append('file', file)
    uploadFormData.append('upload_preset', 'ngocdiem_law')
    uploadFormData.append('cloud_name', cloudinaryCloudName)

    console.log('[v0] Uploading to Cloudinary cloud:', cloudinaryCloudName)

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/auto/upload`,
      {
        method: 'POST',
        body: uploadFormData,
      }
    )

    console.log('[v0] Cloudinary response status:', response.status)

    const data = await response.json()

    if (!response.ok) {
      console.error('[v0] Cloudinary error:', data)
      return NextResponse.json(
        { error: data.error?.message || 'Upload failed' },
        { status: response.status }
      )
    }

    console.log('[v0] Upload successful:', data.secure_url)

    return NextResponse.json({
      secure_url: data.secure_url,
      public_id: data.public_id,
      resource_type: data.resource_type,
    })
  } catch (error) {
    console.error('[v0] Upload error:', error)
    return NextResponse.json(
      { error: 'Lỗi máy chủ khi xử lý tệp', detail: String(error) },
      { status: 500 }
    )
  }
}
