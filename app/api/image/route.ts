import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { PUBLIC_FOLDER } from "@/constants/public-folder";

const SOURCE_NAME = path.basename(PUBLIC_FOLDER.RAW);

export async function GET(request: NextRequest) {
	const { searchParams } = new URL(request.url);
	const size = searchParams.get("size"); // 'small' hoặc 'large'
	const name = searchParams.get("name");

	if (!name || !size) {
		return new NextResponse("Missing parameters", { status: 400 });
	}

	// Xác định thư mục đích dựa vào tham số `size` gửi lên từ Client
	const folderSize = size.toLowerCase() === "large" ? "Large" : "Small";
	const filePath = path.join(
		PUBLIC_FOLDER.GENERATED,
		SOURCE_NAME,
		folderSize,
		name,
	);

	try {
		const fileBuffer = await fs.readFile(filePath);

		// Tự động trả về với Header content-type là ảnh jpeg
		return new NextResponse(fileBuffer, {
			headers: {
				"Content-Type": "image/jpeg",
				"Cache-Control": "public, max-age=31536000, immutable", // Cache trình duyệt 1 năm để tải siêu tốc
			},
		});
	} catch (error) {
		return new NextResponse("Image not found", { status: 404 });
	}
}
