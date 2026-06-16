export interface ProgressState {
	total: number;
	processed: number;
	percent: number;
	status: "idle" | "processing" | "completed" | "error";
}

export const progressStore: ProgressState = {
	total: 0,
	processed: 0,
	percent: 0,
	status: "idle",
};
