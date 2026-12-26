// 모든 화면(관리자/회원/전술판/현황)이 함께 쓰는 Firebase 설정과 집계 계산
const firebaseConfig = {
    apiKey: "AIzaSyAVvQNQaLlxu9Bp_vVGKNzkdN5QRN8n8-Y",
    authDomain: "fc-sujilove.firebaseapp.com",
    databaseURL: "https://fc-sujilove-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "fc-sujilove",
    storageBucket: "fc-sujilove.firebasestorage.app",
    messagingSenderId: "157843616872",
    appId: "1:157843616872:web:d9703b157d93166cb177dd"
};

// 기록 키는 '분기-월-주차-선수ID', 값은 { a: 참석이면 3 아니면 0, t: 포인트 }
const ATTEND_SCORE = 3;
const SEASON_YEAR = new Date().getFullYear();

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

// 조건에 맞는 주차의 출석 횟수와 포인트를 선수별로 따로 합산
// inRange(month, week)가 true인 기록만 더한다. 반환: { 선수ID: { attend, point } }
function tallyRecords(points, inRange) {
    const totals = {};
    Object.keys(points).forEach((key) => {
        const [, month, week, memberId] = key.split('-');
        if (!inRange(Number(month), Number(week))) return;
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
