import { NextRequest, NextResponse } from 'next/server'

const cloudinaryCloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
const cloudinaryApiKey = process.env.CLOUDINARY_API_KEY
const cloudinaryApiSecret = process.env.CLOUDINARY_API_SECRET

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  try {
    if (!cloudinaryCloudName || !cloudinaryApiKey || !cloudinaryApiSecret) {
      console.error(' Missing Cloudinary credentials')
      return NextResponse.json({ error: 'Thiếu cấu hình Cloudinary' }, { status: 500 })
    }

    const { publicId, resourceType = 'raw' } = await request.json()

    if (!publicId) {
      return NextResponse.json({ error: 'Thiếu publicId' }, { status: 400 })
    }

    const authHeader = Buffer.from(`${cloudinaryApiKey}:${cloudinaryApiSecret}`).toString('base64')
    const params = new URLSearchParams()
    params.append('public_ids[]', publicId)

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudinaryCloudName}/resources/${resourceType}/upload`,
      {
        method: 'DELETE',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params,
      }
    )

    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      console.error(' Failed to delete Cloudinary file:', data)
      return NextResponse.json(
        { error: data.error?.message || 'Không thể xóa tệp khỏi Cloudinary' },
        { status: response.status }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error(' Cloudinary delete error:', error)
    return NextResponse.json(
      { error: 'Lỗi máy chủ khi xóa tệp', detail: String(error) },
      { status: 500 }
    )
  }
}
