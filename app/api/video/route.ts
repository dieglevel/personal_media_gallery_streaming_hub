import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import ffmpeg from "fluent-ffmpeg";
import { PassThrough } from "stream";
import { PUBLIC_FOLDER } from "@/constants/public-folder";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const videoName = searchParams.get("name");
    const quality = searchParams.get("quality") || "720p"; // Mặc định là 720p nếu không truyền

    if (!videoName) {
      return new NextResponse("Thiếu tham số name", { status: 400 });
    }

    const safeName = path.basename(videoName);
    const videoPath = path.join(PUBLIC_FOLDER.RAW, safeName);

    if (!fs.existsSync(videoPath)) {
      return new NextResponse("Video không tồn tại", { status: 404 });
    }

    const videoSize = fs.statSync(videoPath).size;

    // ======================================================================
    // 🌟 TRƯỜNG HỢP 1: XEM CHẤT LƯỢNG GỐC (RAW) - Dùng HTTP Range Requests tiêu chuẩn
    // ======================================================================
    if (quality === "raw") {
      const range = request.headers.get("range");

      if (!range) {
        const fileStream = fs.createReadStream(videoPath);
        return new NextResponse(fileStream as any, {
          headers: {
            "Content-Type": "video/mp4",
            "Content-Length": videoSize.toString(),
          },
        });
      }

      const parts = range.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const CHUNK_SIZE = 1024 * 1024; // 1MB cho mạng Cloudflare Tunnel
      const end = parts[1] ? parseInt(parts[1], 10) : Math.min(start + CHUNK_SIZE, videoSize - 1);

      const contentLength = end - start + 1;
      const videoStream = fs.createReadStream(videoPath, { start, end });

      return new NextResponse(videoStream as any, {
        status: 206,
        statusText: "Partial Content",
        headers: {
          "Content-Range": `bytes ${start}-${end}/${videoSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": contentLength.toString(),
          "Content-Type": "video/mp4",
        },
      });
    }

    // ======================================================================
    // 🌟 TRƯỜNG HỢP 2: HẠ CHẤT LƯỢNG REALTIME (720p hoặc 480p) - Dùng FFmpeg
    // ======================================================================
    const outputStream = new PassThrough();
    const ff = ffmpeg(videoPath)
      .videoCodec("libx264")
      .audioCodec("aac")
      .format("mp4")
      .outputOptions(["-movflags frag_keyframe+empty_moov+faststart"]);

    // Cấu hình thông số dựa theo chất lượng được chọn từ giao diện
    if (quality === "480p") {
      ff.size("?x480").videoBitrate("800k").audioBitrate("96k");
    } else {
      // Mặc định hoặc khi chọn 720p
      ff.size("?x720").videoBitrate("1500k").audioBitrate("128k");
    }

    ff.on("error", (err) => {
      console.error("FFmpeg error:", err.message);
      outputStream.destroy();
    }).pipe(outputStream, { end: true });

    return new NextResponse(outputStream as any, {
      headers: {
        "Content-Type": "video/mp4",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });

  } catch (error) {
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}