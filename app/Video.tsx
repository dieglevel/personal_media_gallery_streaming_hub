"use client";

import { useEffect, useState } from "react";

type VideoItem = {
	name: string;
	size: string;
};

export default function VideoGalleryPage() {
	const [videos, setVideos] = useState<VideoItem[]>([]);
	const [currentVideo, setCurrentVideo] = useState<string | null>(null);
	const [loading, setLoading] = useState(true);

	// 🌟 Thêm State quản lý chất lượng ở đầu Component
	const [quality, setQuality] = useState<"raw" | "720p" | "480p">("720p");

	// 1. Gọi API lấy danh sách video khi tải trang
	useEffect(() => {
		fetch("/api/videos")
			.then((res) => res.json())
			.then((data) => {
				setVideos(data);
				if (data.length > 0) {
					setCurrentVideo(data[0].name); // Mặc định chọn video đầu tiên
				}
				setLoading(false);
			})
			.catch(() => setLoading(false));
	}, []);

	if (loading) {
		return (
			<div className="flex min-h-screen items-center justify-center bg-slate-950 text-white">
				<p className="animate-pulse text-sm font-semibold">
					{" "}
					đang tải danh sách video local...
				</p>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-slate-950 text-slate-100 p-6 lg:p-12">
			<div className="max-w-[1600px] mx-auto">
				<h1 className="text-2xl font-black mb-8 bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
					🎬 Local Video Stream Center
				</h1>

				<div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
					{/* CỘT TRÁI: KHU VỰC PHÁT VIDEO (Chiếm 3/4 độ rộng) */}
					<div className="lg:col-span-3 space-y-4">
						{currentVideo ? (
							<div className="overflow-hidden rounded-2xl border border-slate-800 bg-black shadow-2xl">
								<video
									// 🌟 QUAN TRỌNG: Đưa cả quality vào key để khi người dùng đổi độ phân giải,
									// thẻ video bắt buộc phải load lại nguồn dữ liệu mới từ API ngay lập tức.
									key={`${currentVideo}-${quality}`}
									controls
									autoPlay
									preload="metadata"
									className="w-full h-auto max-h-[75vh] aspect-video object-contain mx-auto"
								>
									{/* Gửi kèm cả tham số name và chất lượng quality lên API */}
									<source
										src={`/api/video?name=${encodeURIComponent(currentVideo)}&quality=${quality}`}
										type="video/mp4"
									/>
									Trình duyệt không hỗ trợ xem video trực tuyến.
								</video>
							</div>
						) : (
							<div className="aspect-video rounded-2xl border border-dashed border-slate-800 bg-slate-900/50 flex items-center justify-center text-slate-500">
								Chưa có video nào được chọn
							</div>
						)}

						{/* Bảng điều khiển thông tin và Chọn độ phân giải */}
						{currentVideo && (
							<div className="p-4 bg-slate-900/60 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
								<div className="flex-1 min-w-0">
									<h2 className="text-base font-bold text-white truncate">
										{currentVideo}
									</h2>
									<p className="text-xs text-slate-400 mt-0.5">
										{quality === "raw"
											? "Chế độ: Gốc (Không nén, tốn băng thông)"
											: `Chế độ mã hóa: Transcode Realtime ${quality}`}
									</p>
								</div>

								{/* 🌟 NÚT BẤM CHỌN ĐỘ PHÂN GIẢI (UI CHẤT LƯỢNG) */}
								<div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-center">
									{(["480p", "720p", "raw"] as const).map((q) => (
										<button
											key={q}
											onClick={() => setQuality(q)}
											className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
												quality === q
													? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
													: "text-slate-400 hover:text-white hover:bg-slate-900"
											}`}
										>
											{q === "raw" ? "GỐC (RAW)" : q.toUpperCase()}
										</button>
									))}
								</div>
							</div>
						)}
					</div>

					{/* CỘT PHẢI: DANH SÁCH VIDEO PLAYLIST (Chiếm 1/4 độ rộng) */}
					<div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 h-[75vh] flex flex-col">
						<h3 className="font-bold text-sm uppercase tracking-wider text-slate-400 mb-4 px-2">
							Danh sách File ({videos.length})
						</h3>

						<div className="flex-1 overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-slate-800">
							{videos.length === 0 ? (
								<p className="text-xs text-slate-500 text-center py-8">
									Không tìm thấy video nào trong thư mục /videos
								</p>
							) : (
								videos.map((video) => (
									<button
										key={video.name}
										onClick={() => setCurrentVideo(video.name)}
										className={`w-full text-left p-3 rounded-xl border transition-all duration-200 group flex flex-col gap-1 ${
											currentVideo === video.name
												? "bg-indigo-600/20 border-indigo-500 text-white shadow-lg"
												: "bg-slate-900/80 border-slate-800 text-slate-300 hover:bg-slate-800/60 hover:border-slate-700"
										}`}
									>
										<span className="text-sm font-semibold truncate w-full group-hover:text-white">
											{video.name}
										</span>
										<span
											className={`text-[11px] ${currentVideo === video.name ? "text-indigo-300" : "text-slate-500"}`}
										>
											💾 {video.size}
										</span>
									</button>
								))
							)}
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
