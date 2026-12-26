// 모든 화면(관리자/회원/전술판/현황)이 함께 쓰는 Firebase 설정과 집계 계산
const firebaseConfig = {
    apiKey: "AIzaSyCEvFFzBOqz_2aoSdYeA_cr4MxXpGgjU9E",
    authDomain: "fc-sujilove-app.firebaseapp.com",
    databaseURL: "https://fc-sujilove-app-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "fc-sujilove-app",
    storageBucket: "fc-sujilove-app.firebasestorage.app",
    messagingSenderId: "838384544546",
    appId: "1:838384544546:web:027f2f96ecc7a5ce4b537b"
};

// 기록 값은 { a: 참석이면 3 아니면 0, t: 포인트 }
const ATTEND_SCORE = 3;

// 기록 키는 '분기-월-주차-선수ID-연도'. 앱을 처음 쓴 2026년 기록에는 연도가 붙어 있지 않다
const FIRST_YEAR = 2026;
const CURRENT_YEAR = Math.max(FIRST_YEAR, new Date().getFullYear());

function toQuarter(month) { return Math.ceil(month / 3); }

function recordKey(year, month, week, memberId) {
    const key = `${toQuarter(month)}-${month}-${week}-${memberId}`;
    return year === FIRST_YEAR ? key : `${key}-${year}`;
}

function parseRecordKey(key) {
    const [, month, week, memberId, year] = key.split('-');
    return { year: Number(year || FIRST_YEAR), month: Number(month), week: Number(week), memberId };
}

// 연도 콤보박스 목록 (첫 해부터 올해까지. 12월에는 다음 해도 미리 고를 수 있음)
function yearOptions(selected) {
    const lastYear = new Date().getMonth() === 11 ? CURRENT_YEAR + 1 : CURRENT_YEAR;
    let html = '';
    for (let y = FIRST_YEAR; y <= lastYear; y++) {
        html += `<option value="${y}" ${y === selected ? 'selected' : ''}>${y}년</option>`;
    }
    return html;
}

// 출석이나 포인트가 있는 가장 최근 기록의 { year, month }. 기록이 없으면 이번 달
function latestRecordMonth(points) {
    let latest = null;
    Object.keys(points).forEach((key) => {
        if (!(points[key].a > 0 || points[key].t > 0)) return;
        const { year, month } = parseRecordKey(key);
        if (!latest || year > latest.year || (year === latest.year && month > latest.month)) latest = { year, month };
    });
    return latest || { year: CURRENT_YEAR, month: new Date().getMonth() + 1 };
}

// 해당 연/월의 일요일 날짜 목록 반환 (예: 2026년 7월 -> [5, 12, 19, 26])
function getSundays(year, month) {
    const dates = [];
    const daysInMonth = new Date(year, month, 0).getDate();
    for (let d = 1; d <= daysInMonth; d++) {
        if (new Date(year, month - 1, d).getDay() === 0) dates.push(d);
    }
    return dates;
}

function isAttended(record) {
    return !!record && Number(record.a) === ATTEND_SCORE;
}

// 해당 연도에서 조건에 맞는 주차의 출석 횟수와 포인트를 선수별로 따로 합산
// inRange(month, week)가 true인 기록만 더한다. 반환: { 선수ID: { attend, point } }
function tallyRecords(points, year, inRange) {
    const totals = {};
    Object.keys(points).forEach((key) => {
        const { year: recordYear, month, week, memberId } = parseRecordKey(key);
        if (recordYear !== year || !inRange(month, week)) return;
        const total = totals[memberId] || (totals[memberId] = { attend: 0, point: 0 });
        if (isAttended(points[key])) total.attend += 1;
        total.point += Number(points[key].t) || 0;
    });
    return totals;
}

function getTotal(totals, memberId) {
    return totals[memberId] || { attend: 0, point: 0 };
}

// 메달 기준 점수 (기존 방식 그대로: 출석 1회 3점 + 포인트)
function getMedalScore(total) {
    return total.attend * ATTEND_SCORE + total.point;
}
