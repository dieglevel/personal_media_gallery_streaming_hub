import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { PUBLIC_FOLDER } from "@/constants/public-folder";

type RouteParams = {
	params: Promise<{
		filename: string;
	}>;
};

export async function GET(request: NextRequest, { params }: RouteParams) {
	try {
		const { filename } = await params;
		const decodedFilename = decodeURIComponent(filename);

		// 1. Tách phần tên và phần đuôi mở rộng của file nhận được từ Client
		const parsedPath = path.parse(decodedFilename);
		const baseName = parsedPath.name; // Ví dụ: "photo-123"

		// 2. Tìm kiếm file thực tế trong thư mục RAW (chấp nhận mọi loại đuôi ảnh gốc)
		const filesInRaw = fs.readdirSync(PUBLIC_FOLDER.RAW);

		// Tìm file có tên trùng khớp (không phân biệt đuôi gốc là gì)
		const actualFileName = filesInRaw.find(
			(file) =>
				path.parse(file).name.toLowerCase() === baseName.toLowerCase(),
		);

		if (!actualFileName) {
			return new NextResponse("File không tồn tại trên hệ thống", {
				status: 404,
			});
		}

		// Đường dẫn thực tế để đọc dữ liệu từ ổ cứng
		const filePath = path.join(PUBLIC_FOLDER.RAW, actualFileName);
		const stats = fs.statSync(filePath);

		// 3. Ép tên file tải về máy người dùng LUÔN LUÔN có đuôi viết hoa .JPG
		const forcedDownloadName = `${baseName}.JPG`;

		// 4. Tạo Stream đọc file tối ưu bộ nhớ RAM
		// @ts-ignore
		const fileStream = fs.createReadStream(filePath);

		// 5. Trả về Stream kèm Header chỉ định lưu bằng đuôi .JPG
		return new NextResponse(fileStream as any, {
			headers: {
				// Trình duyệt sẽ dựa vào đây để đặt tên file mặc định khi người dùng bấm lưu
				"Content-Disposition": `attachment; filename="${encodeURIComponent(forcedDownloadName)}"`,
				"Content-Type": "image/jpeg", // Định dạng ảnh chuẩn JPEG
				"Content-Length": stats.size.toString(),
				"Cache-Control": "no-store, max-age=0",
			},
		});
	} catch (error) {
		return new NextResponse(
			JSON.stringify({
				error: "Download failed",
				message: error instanceof Error ? error.message : "Unknown error",
			}),
			{ status: 500, headers: { "Content-Type": "application/json" } },
		);
	}
}
