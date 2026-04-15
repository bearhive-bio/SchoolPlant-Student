import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import {
  getFirestore,
  collection,
  getDocs,
  query,
  where,
  addDoc,
  serverTimestamp,
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyCbM2BgbSe8Ki6ycGPMeBppWJEWKU9r7ic',
  authDomain: 'schoolplant-question.firebaseapp.com',
  projectId: 'schoolplant-question',
  storageBucket: 'schoolplant-question.firebasestorage.app',
  messagingSenderId: '555043171839',
  appId: '1:555043171839:web:40f6821f31e38607dd0bca',
  measurementId: 'G-FH4YQXJ5M4',
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

let currentQuestions = [];
let currentIndex = 0;
let score = 0;
let isClickable = true;
let studentInfo = { className: '', seatName: '', studentName: '', route: '' };

const shuffleArray = (array) => {
  let shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// 1. 開始測驗 (讀取題目)
window.startQuiz = async (levelName) => {
  const sClass = document.getElementById('sClass').value.trim();
  const sSeat = document.getElementById('sSeat').value.trim();
  const sName = document.getElementById('sName').value.trim();

  if (!sClass || !sSeat || !sName) return alert('請先填寫資料！');

  studentInfo = {
    className: sClass,
    seatName: sSeat,
    studentName: sName,
    route: levelName,
  };
  document.getElementById('studentTag').innerText = `${sClass} ${sName}`;
  document.getElementById('loadingMsg').classList.remove('hidden');

  try {
    // 修改處：確認抓取 plant_questions 集合
    const qQuery = query(
      collection(db, 'plant_questions'),
      where('level', '==', levelName)
    );
    const snapshot = await getDocs(qQuery);

    let allQuestions = [];
    snapshot.forEach((doc) => allQuestions.push({ id: doc.id, ...doc.data() }));

    if (allQuestions.length === 0) {
      alert(`找不到【${levelName}】的題目，請檢查後台題庫！`);
      return;
    }

    currentQuestions = shuffleArray(allQuestions).slice(0, 20);
    currentIndex = 0;
    score = 0;

    document.getElementById('homeScreen').classList.add('hidden');
    document.getElementById('quizScreen').classList.remove('hidden');
    renderQuestion();
  } catch (error) {
    console.error('讀取失敗:', error);
    alert('資料庫連線失敗，請檢查金鑰設定。');
  } finally {
    document.getElementById('loadingMsg').classList.add('hidden');
  }
};

const renderQuestion = () => {
  isClickable = true;
  const q = currentQuestions[currentIndex];
  const total = currentQuestions.length;

  document.getElementById('progressText').innerText = `第 ${
    currentIndex + 1
  } / ${total} 題`;
  document.getElementById('progressBar').style.width = `${
    ((currentIndex + 1) / total) * 100
  }%`;

  const contentArea = document.getElementById('questionContent');
  if (q.type === 'image') {
    contentArea.innerHTML = `<img src="${q.content}" class="w-full max-h-full object-contain">`;
  } else {
    contentArea.innerHTML = `<p class="text-lg font-medium p-4 text-center">${q.content}</p>`;
  }

  const optionsArea = document.getElementById('optionsArea');
  optionsArea.innerHTML = '';
  const shuffledOptions = shuffleArray(q.options);

  shuffledOptions.forEach((opt) => {
    const btn = document.createElement('button');
    btn.innerText = opt;
    btn.className =
      'w-full text-left font-bold bg-white border-2 border-slate-200 rounded-xl p-4 option-btn';
    btn.onclick = () => handleAnswer(btn, opt, q.answer);
    optionsArea.appendChild(btn);
  });
};

const handleAnswer = (clickedBtn, selectedAnswer, correctAnswer) => {
  if (!isClickable) return;
  isClickable = false;
  const allBtns = document.querySelectorAll('.option-btn');

  if (selectedAnswer === correctAnswer) {
    clickedBtn.classList.add(
      'border-emerald-500',
      'bg-emerald-50',
      'text-emerald-700'
    );
    score++;
  } else {
    clickedBtn.classList.add('border-red-500', 'bg-red-50', 'text-red-700');
    allBtns.forEach((btn) => {
      if (btn.innerText === correctAnswer)
        btn.classList.add('border-emerald-500', 'bg-emerald-50');
    });
  }

  setTimeout(() => {
    currentIndex++;
    if (currentIndex < currentQuestions.length) renderQuestion();
    else showResult();
  }, 1500);
};

const showResult = async () => {
  document.getElementById('quizScreen').classList.add('hidden');
  document.getElementById('resultScreen').classList.remove('hidden');
  document.getElementById(
    'scoreText'
  ).innerText = `${score} / ${currentQuestions.length}`;

  try {
    await addDoc(collection(db, 'student_records'), {
      className: studentInfo.className,
      seat: studentInfo.seatName,
      name: studentInfo.studentName,
      route: studentInfo.route,
      score: score,
      totalQuestions: currentQuestions.length,
      submitTime: serverTimestamp(),
    });
  } catch (e) {
    console.error(e);
  }
};

window.viewRanking = async () => {
  const listDiv = document.getElementById('rankingList');
  document.getElementById('rankingPanel').classList.replace('hidden', 'flex');
  listDiv.innerHTML = '讀取中...';

  const q = query(
    collection(db, 'student_records'),
    where('className', '==', studentInfo.className),
    where('route', '==', studentInfo.route)
  );

  const snapshot = await getDocs(q);
  let records = [];
  snapshot.forEach((doc) => records.push(doc.data()));
  records.sort((a, b) => b.score - a.score);

  listDiv.innerHTML = '';
  records.slice(0, 10).forEach((rec, i) => {
    const item = document.createElement('div');
    item.className = 'flex justify-between p-3 mb-2 bg-slate-50 rounded-lg';
    item.innerHTML = `<span>${i + 1}. ${
      rec.name
    }</span><span class="font-bold">${rec.score}分</span>`;
    listDiv.appendChild(item);
  });
};

window.closeRanking = () =>
  document.getElementById('rankingPanel').classList.replace('flex', 'hidden');
window.backToHome = () => location.reload();
