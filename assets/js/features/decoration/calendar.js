const lunarEpoch = Date.UTC(1900, 0, 31);
const dayMs = 86_400_000;

function lunarMark(year, month, day, years) {
    // Use the visitor's civil date, not the elapsed time since a local midnight.
    if (year < 1900) return 0;
    let remaining = (Date.UTC(year, month - 1, day) - lunarEpoch) / dayMs;
    if (remaining < 0) return 0;

    // Each entry is one lunar year: 12 month-length bits, a 4-bit leap
    // month number (0 for none), and one bit for a long leap month.
    for (const bits of years) {
        const leapMonth = (bits >> 12) & 15;
        for (let m = 1; m <= 12; m++) {
            const length = 29 + ((bits >> (m - 1)) & 1);
            if (remaining < length) return m * 100 + remaining + 1;
            remaining -= length;
            if (m === leapMonth) {
                const leapLength = 29 + ((bits >> 16) & 1);
                if (remaining < leapLength) return 0;
                remaining -= leapLength;
            }
        }
    }
    return 0;
}

export function selectScene(rules, date, lunarYears = []) {
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const solar = month * 100 + day;
    let lunar;
    for (const { scene, calendar, start, end } of rules) {
        const mark = calendar === 'lunar'
            ? (lunar ??= lunarMark(date.getFullYear(), month, day, lunarYears))
            : solar;
        if (!mark) continue;
        const matches = start > end ? mark >= start || mark <= end : mark >= start && mark <= end;
        if (matches) return scene;
    }
    return null;
}
