let lastTimeStamp = 0;
let sequence = 0;

export function generateCalculateID(): string {
	let now = Date.now();

	if (now === lastTimeStamp) {
		sequence += 1;
		if (sequence > 9999) {
			while (now <= lastTimeStamp) {
				now = Date.now();
			}
			sequence = 0;
		}
	} else {
		sequence = 0;
	}

	lastTimeStamp = now;
	const seq = String(sequence).padStart(4, "0");

	return `${now}${seq}`;
}
