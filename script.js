"use strict";

const $ = (selector,root=document) => root.querySelector(selector);
const $$ = (selector,root=document) => [...root.querySelectorAll(selector)];

const pageNames = [
  "Басты бет",
  "Автор туралы",
  "Шығарма мазмұны",
  "Өлеңді / шығарманы оқу",
  "Тақырып пен идея",
  "Көркемдік талдау",
  "Терминдер",
  "Практикалық жұмыс",
  "Командалық ойын",
  "Үй тапсырмасы",
  "Қорытынды"
];

function escapeHTML(s) {
  return String(s ?? "").replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",
    '"':"&quot;","'":"&#39;"
  })[c]);
}

function lookup(id) {
  return LESSONS.find(x=>x.number===Number(id));
}

function home() {
  document.body.innerHTML=`
    <header class="home-header">
      <div style="color:#80efbc;font-size:25px;font-weight:900">
        BY DARKHAN
      </div>
      <h1>ҚАЗАҚ ӘДЕБИЕТІ</h1>
      <p>27 интерактивті сабақ · 8 бөлім · 80 минуттық сабақтар</p>
    </header>
    <main class="home-grid" id="cards"></main>`;

  $("#cards").innerHTML=LESSONS.map(x=>`
    <a class="home-card" href="./sabak${String(x.number).padStart(2,"0")}/index.html">
      <div class="number">№${x.number} · Тақырып ${escapeHTML(x.code)}</div>
      <h2>${escapeHTML(x.title)}</h2>
      <p>${escapeHTML(x.author)}</p>
      <p>${escapeHTML(x.genre)}</p>
    </a>
  `).join("");
}

let currentPage=0;
let studentCount=25;
let remaining=80*60;
let timerRunning=false;
let timerInterval=null;
let scores=[0,0,0];
let quizNumber=0;
let selectedTeam=0;
let activeLesson=null;
let boardCtx=null;

function isPoetry(x) {
  return x.genre==="Өлең" ||
    x.genre==="Өлеңге талдау" ||
    x.genre==="Поэма";
}

function teamCounts() {
  return [
    Math.ceil(studentCount/3),
    Math.ceil((studentCount-1)/3),
    Math.floor(studentCount/3)
  ];
}

function photoMarkup() {
  return `<div class="photo-grid"></div>`;
}

function card(heading,body) {
  return `<div class="card"><h2>${heading}</h2>${body}</div>`;
}

function renderLesson(x) {
  activeLesson=x;
  const saved=Number(localStorage.getItem("students-"+x.number));
  studentCount=Number.isInteger(saved)&&saved>=1&&saved<=60?saved:25;

  document.body.innerHTML=`
    <aside class="sidebar">
      <div class="brand">📚 QAZAQ ADEBIETI</div>
      <a class="home-link" href="../index.html">← Барлық сабақтар</a>
      <div class="timer" id="timer">80:00</div>
<div class="left-navigation">
  <button class="btn" id="leftPrev">← Артқа</button>
  <button class="btn primary" id="leftNext">Келесі →</button>
  <button class="btn board-open" id="leftBoard">✏️ Тақта</button>
  <button class="btn" id="leftFullscreen">⛶ Толық экран</button>
</div>
      <button class="btn" id="timerButton">▶ Бастау</button>
      <nav class="nav-list" id="menu"></nav>
      <div style="text-align:center;color:#ffd27c;padding:8px">BY DARKHAN</div>
    </aside>
    <main class="main" id="slides"></main>
    <footer class="footer-nav">
      <button class="btn" id="prev">← Артқа</button>
      <button class="btn board-open" id="openBoard">✏️ Интерактивті тақта</button>
      <span class="counter" id="counter"></span>
      <button class="btn darkhan-fullscreen-btn" id="fullscreenButton">⛶ Толық экран</button>
<button class="btn primary" id="next">Келесі →</button>
    </footer>
    <div class="board-modal" id="boardModal">
      <div class="board-head">
        <h2>✏️ Үлкен интерактивті тақта</h2>
        <button class="btn" id="closeBoard">✕ Жабу</button>
      </div>
      <div class="board-canvas-wrap">
        <canvas id="drawBoard"></canvas>
      </div>
      <div class="board-tools">
        <button class="btn" id="pen">✏️ Қалам</button>
        <button class="btn" id="eraser">Өшіргіш</button>
        <input type="color" id="drawColor" value="#111111" aria-label="Түс таңдау">
        <input type="range" id="drawWidth" min="1" max="24" value="4" aria-label="Қалам қалыңдығы">
        <button class="btn" id="undo">↶ Қайтару</button>
        <button class="btn" id="clearBoard">Тазалау</button>
        <button class="btn" id="saveBoard">PNG сақтау</button>
      </div>
    </div>`;

  $("#menu").innerHTML=pageNames.map((name,i)=>`
    <button class="nav-btn" data-page="${i}">
      ${i+1}. ${name}
    </button>
  `).join("");

  const chapter=`<span class="gold">Тақырып ${escapeHTML(x.code)}</span>`;

  const slides=[
    `<h1>${escapeHTML(x.title)}</h1>
     ${card("Бүгінгі сабақ",`
      <p>${chapter}</p>
      <p><span class="blue">Автор:</span> ${escapeHTML(x.author)}</p>
      <p><span class="green">Жанр:</span> ${escapeHTML(x.genre)}</p>
      <p><span class="gold">Негізгі бағыт:</span> ${escapeHTML(x.focus)}</p>
     `)}
     ${studentPanel()}
     ${photoMarkup()}`,

    `<h1>Автор туралы</h1>
     ${card(escapeHTML(x.author),`
       <p>Бұл сабақта автордың әдеби мұрасын, шығармашылық бағытын,
       шығармасының тарихи және рухани мазмұнын қарастырамыз.</p>
       <p><span class="blue">Зерттеу сұрағы:</span>
       ${escapeHTML(x.author)} шығармасы арқылы қандай қоғамдық
       немесе адамгершілік мәселе көтерілгенін анықтаймыз.</p>
       <p>Автордың өмірбаянын жазғанда нақты дереккөзге,
       жылдарға және шығармашылық фактілерге сүйену қажет.</p>
     `)}
     ${photoMarkup()}`,

    `<h1>Шығарма мазмұны</h1>
     ${card(escapeHTML(x.title),`
       <p><span class="gold">Жанры:</span> ${escapeHTML(x.genre)}</p>
       <p><span class="blue">Талдау бағыты:</span> ${escapeHTML(x.focus)}</p>
       <p>Шығарманы оқығанда алдымен негізгі оқиғаларды немесе
       лирикалық ойдың дамуын анықтаймыз. Содан кейін автордың
       сол ойды қандай көркемдік тәсілмен жеткізгенін қарастырамыз.</p>
       <p>Прозада кейіпкер әрекетіне, тартысқа және композицияға
       назар аударылады. Поэзияда лирикалық бейне, шумақ,
       ырғақ және көркем тіл зерттеледі.</p>
     `)}
     ${photoMarkup()}`,

    `<h1>📖 Шығарманы оқу</h1>
     ${readingHTML(x)}
     ${photoMarkup()}`,

    `<h1>Тақырып пен идея</h1>
     ${card("Тақырып",`
       <p>${escapeHTML(x.focus)}</p>
       <p>Тақырып — әдеби шығармада сөз болатын өмірлік
       құбылыстар мен мәселелер жүйесі.</p>
     `)}
     ${card("Идея",`
       <p>Идея — автордың көтерілген мәселеге қатысты
       негізгі ойы мен көзқарасы.</p>
       <p><span class="green">Талдау тәсілі:</span> тақырыпты ата,
       шығармадағы дәлелді тап, сол дәлелдің авторлық ойға
       қатысын түсіндір.</p>
     `)}
     ${photoMarkup()}`,

    `<h1>Көркемдік талдау</h1>
     ${card("Көркем тілдің қызметі",`
       <p><span class="gold">Эпитет</span> — заттың немесе құбылыстың
       бейнелі белгісін көрсететін анықтауыш.</p>
       <p><span class="blue">Теңеу</span> — бір нәрсені екінші
       нәрсемен салыстыра суреттеу тәсілі.</p>
       <p><span class="green">Метафора</span> — ұқсастық негізінде
       ауыспалы мағына жасау.</p>
       <p><span class="pink">Композиция</span> — шығарма
       бөліктерінің ұйымдасу жүйесі.</p>
       <p>Бұл тәсілдердің нақты қолданылған жерін түпнұсқа
       мәтіннен іздеп, мағынасын талдаймыз.</p>
     `)}
     ${photoMarkup()}`,

    `<h1>Әдеби терминдер</h1>
     ${card("Негізгі ұғымдар",`
       <p><span class="gold">Тақырып:</span> шығармада көтерілген мәселе.</p>
       <p><span class="blue">Идея:</span> автордың негізгі ойы.</p>
       <p><span class="green">Жанр:</span> шығарманың әдеби түрі.</p>
       <p><span class="pink">Кейіпкер:</span> оқиғаға қатысатын көркем бейне.</p>
       <p><span class="gold">Лирикалық кейіпкер:</span>
       поэзиядағы сезім мен ойды жеткізуші бейне.</p>
       <p><span class="blue">Композиция:</span>
       шығарма құрылымының ұйымдасуы.</p>
     `)}`,

    `<h1>✍️ Практикалық жұмыс</h1>
     <p>Барлық тапсырманы дәптерге жазып орындаңдар.</p>
     ${practiceHTML(x)}`,

    `<h1>🏆 Командалық ойын</h1>
     ${studentPanel()}
     <div class="card">
       <h2>Үш команданың ұпайлары</h2>
       <div class="team-grid" id="scoreGrid"></div>
       <p>Сұраққа жауап беретін команданы таңда:</p>
       <div id="teamSelect"></div>
     </div>
     <div class="card" id="quizBox"></div>`,

    `<h1>🏠 Үй тапсырмасы</h1>
     ${card("Жеке шығармашылық тапсырма",`
       <h3>${escapeHTML(x.title)}</h3>
       <p>${escapeHTML(x.homework)}</p>
       <p>Жұмысты сауатты, нақты дәлелмен орында.
       Қажет болған жағдайда шығарма мәтінінен мысал келтір.</p>
     `)}`,

    `<h1>Сабақты қорытындылау</h1>
     ${card("Бүгін не үйрендік?",`
       <p>Шығарманың <span class="gold">тақырыбын</span>,
       <span class="blue">идеясын</span> және
       <span class="green">көркемдік ерекшелігін</span> талдадық.</p>
       <p>Автордың негізгі көзқарасын түсіндіруге,
       әдеби терминдерді қолдануға және жазбаша
       пікір дәлелдеуге жаттықтық.</p>
       <h2 style="color:#ffd27c">Назарларыңызға рақмет!</h2>
     `)}`
  ];

  $("#slides").innerHTML=slides.map((s,i)=>`
    <section class="slide" id="slide${i}">
      ${s}
    </section>
  `).join("");

  $$(".nav-btn").forEach(button=>
    button.addEventListener("click",()=>showPage(Number(button.dataset.page)))
  );

  $("#leftPrev").onclick=()=>showPage(currentPage-1);
  $("#leftNext").onclick=()=>showPage(currentPage+1);
  $("#leftBoard").onclick=openBoard;

  $("#leftFullscreen").onclick=async()=>{
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch(error) {
      alert("Толық экран ашылмады. F11 басып көр.");
    }
  };

  document.addEventListener("fullscreenchange",()=>{
    const button=$("#leftFullscreen");
    if(button) {
      button.textContent=document.fullscreenElement
        ?"⤢ Экраннан шығу"
        :"⛶ Толық экран";
    }
  });

  $("#prev").onclick=()=>showPage(currentPage-1);
  $("#next").onclick=()=>showPage(currentPage+1);
  $("#timerButton").onclick=toggleTimer;
  $("#openBoard").onclick=openBoard;

  $("#fullscreenButton").onclick=async()=>{
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch(error) {
      alert("Толық экран ашылмады. F11 басып көр.");
    }
  };

  document.addEventListener("fullscreenchange",()=>{
    const button=$("#fullscreenButton");
    if(button) {
      button.textContent=document.fullscreenElement
        ?"⤢ Толық экраннан шығу"
        :"⛶ Толық экран";
    }
  });
  $("#closeBoard").onclick=closeBoard;

  $$(".student-minus").forEach(b=>b.onclick=()=>changeStudents(-1));
  $$(".student-plus").forEach(b=>b.onclick=()=>changeStudents(1));
  $$(".student-input").forEach(el=>
    el.addEventListener("change",()=>setStudents(Number(el.value)))
  );

  const zoom=Number(localStorage.getItem("zoom"))||100;
  document.documentElement.style.setProperty("--zoom",zoom/100);

  setupBoard();
  renderStudents();
  loadPoem(x);
  renderQuiz();
  showPage(0);
}

function studentPanel() {
  return `<div class="card">
    <h2>👥 Оқушылар санын өзгерту</h2>
    <div class="students">
      <button class="btn student-minus">−</button>
      <input class="student-input" type="number" min="1" max="60" value="25">
      <button class="btn student-plus">+</button>
    </div>
    <div class="team-grid student-teams"></div>
  </div>`;
}

function renderStudents() {
  $$(".student-input").forEach(e=>e.value=studentCount);
  const a=teamCounts();
  $$(".student-teams").forEach(container=>{
    container.innerHTML=a.map((n,i)=>`
      <div class="team">
        <span>${i+1}-команда</span>
        <strong>${n}</strong>
        <span>оқушы</span>
      </div>`).join("");
  });
}

function setStudents(value) {
  if (!Number.isFinite(value)) return;
  studentCount=Math.max(1,Math.min(60,Math.round(value)));
  localStorage.setItem("students-"+activeLesson.number,studentCount);
  renderStudents();
}

function changeStudents(delta) {
  setStudents(studentCount+delta);
}

function readingHTML(x) {
  const label=isPoetry(x)
    ? "Өлеңнің түпнұсқасын 7–8 шумақ етіп енгіз"
    : "Шығарманың рұқсат етілген оқу үзіндісін енгіз";

  return `
    <div class="card">
      <h2>${escapeHTML(x.title)}</h2>
      <p>Түпнұсқа мәтінді өзгертпей оқу керек.
      Шумақтарды бір бос жолмен бөл.</p>
      <div id="poemDisplay"></div>

      <details>
        <summary style="font-size:24px;color:#ffd27c;cursor:pointer;font-weight:900">
          ✏️ Оқу мәтінін енгізу немесе түзету
        </summary>
        <p>${label}</p>
        <textarea class="poem-editor" id="poemInput"
          placeholder="Түпнұсқа мәтінді осы жерге енгіз. Шумақтарды бос жолмен бөл."></textarea>
        <button class="btn primary" id="savePoem">💾 Мәтінді сақтау</button>
        <p style="font-size:17px;color:#d5e6fb">
          Мәтін осы браузерде сақталады.
          GitHub-та жариялау үшін кейін оны сайт файлдарына енгізу қажет.
        </p>
      </details>
    </div>`;
}

function loadPoem(x) {
  const key="literature-text-"+x.number;
  const input=$("#poemInput");
  const display=$("#poemDisplay");

  if (!input || !display) return;

  const saved=localStorage.getItem(key)||"";
  input.value=saved;

  function draw() {
    const content=input.value.trim();

    if (!content) {
      display.innerHTML=`
        <div class="card">
          <h3>📖 Түпнұсқа мәтін әзірге енгізілмеген</h3>
          <p>Өлеңнің немесе шығарманың нақты мәтінін
          төмендегі редакторға енгізуге болады.</p>
        </div>`;
      return;
    }

    const stanzas=content.split(/\n\s*\n/).filter(Boolean);

    display.innerHTML=stanzas.map((s,i)=>`
      <div class="poem">
        <span class="gold" style="font-size:18px">
          ${i+1}-шумақ / бөлік
        </span>
        ${escapeHTML(s)}
      </div>
    `).join("");
  }

  $("#savePoem").onclick=()=>{
    localStorage.setItem(key,input.value);
    draw();
    alert("Мәтін осы браузерде сақталды!");
  };

  draw();
}

function practiceHTML(x) {
  const f=escapeHTML(x.focus);
  const t=escapeHTML(x.title);
  const variants=[
    ["Әдеби редактор","Шығарма бойынша үш нақты пікір жаз. Олардың біреуін дәлелсіз қалдырып, кейін нақты дәлел қосып толықтыр."],
    ["Кейіпкер зертханасы","Кейіпкер немесе лирикалық бейненің екі қасиетін жаз. Әр қасиетке мәтіннен негіздеме келтір."],
    ["Оқиға картасы","Шығармадағы негізгі үш оқиға немесе үш ой желісін ретімен жазып, өзара байланысын түсіндір."],
    ["Сөз зергері","Шығармадан көркемдік тәсілдерді анықтап, олардың әсерін сипаттайтын төрт сөйлем құрастыр."],
    ["Салыстыру шебері","Шығармадағы екі қарама-қарсы ұстанымды салыстырып, шағын кесте жаса."],
    ["Дәлел детективі","Автор идеясын көрсететін екі дәлел анықтап, әрқайсысына қысқаша түсіндірме жаз."]
  ];

  const start=(x.number-1)%variants.length;
  const chosen=[
    variants[start],
    variants[(start+2)%variants.length],
    variants[(start+4)%variants.length]
  ];

  return `
    <div class="task">
      <strong>1-тапсырма. Тақырыпты анықтау</strong>
      <p>${f}</p>
      <p>Осы бағытқа байланысты шығармадағы негізгі
      мәселені бес сөйлеммен сипатта.</p>
    </div>
    ${chosen.map((q,i)=>`
      <div class="task">
        <strong>${i+2}-тапсырма. ${escapeHTML(q[0])}</strong>
        <p>${escapeHTML(q[1])}</p>
        <p class="green">Жұмыс тақырыбы: ${t}</p>
      </div>
    `).join("")}`;
}

function quizQuestions(x) {
  const genrePool=[
    "Өлең","Әңгіме","Роман","Драма",
    "Поэма","Повесть","Роман-эссе","Роман-эпопея"
  ];

  const authors=[...new Set(LESSONS.map(l=>l.author))];
  const choices=(correct,pool)=>[
    correct,
    ...pool.filter(v=>v!==correct).slice(0,3)
  ];

  const questions=[
    {
      q:"Бұл сабақтағы шығарма авторы кім?",
      a:x.author,
      options:choices(x.author,authors)
    },
    {
      q:"Шығарманың атауы қалай аталады?",
      a:x.title,
      options:choices(x.title,LESSONS.map(l=>l.title))
    },
    {
      q:"Бұл сабақ қай бөлімге жатады?",
      a:String(x.section),
      options:choices(String(x.section),["1","2","3","4","5","6","7","8"])
    },
    {
      q:"Әдеби шығарманың негізгі ойы қалай аталады?",
      a:"Идея",
      options:["Идея","Тақырыпша","Тармақ","Ұйқас"]
    },
    {
      q:"Шығармада сөз болатын мәселе қалай аталады?",
      a:"Тақырып",
      options:["Тақырып","Буын","Шумақ","Тармақ"]
    },
    {
      q:"Бейнелі анықтауыш қалай аталады?",
      a:"Эпитет",
      options:["Эпитет","Диалог","Пролог","Монолог"]
    },
    {
      q:"Екі құбылысты ұқсастырып салыстыру тәсілі?",
      a:"Теңеу",
      options:["Теңеу","Портрет","Сюжет","Кейіптеу"]
    },
    {
      q:"Шығарма бөліктерінің ұйымдасуы?",
      a:"Композиция",
      options:["Композиция","Лексика","Буын","Тармақ"]
    },
    {
      q:"Оқиғаға қатысатын көркем бейне?",
      a:"Кейіпкер",
      options:["Кейіпкер","Ұйқас","Теңеу","Тармақ"]
    },
    {
      q:"Автордың негізгі ойын талдауда не маңызды?",
      a:"Мәтіннен дәлел табу",
      options:[
        "Мәтіннен дәлел табу",
        "Мәтінді оқымау",
        "Дерексіз пікір жазу",
        "Тек атауын көшіру"
      ]
    },
    {
      q:"Әдеби талдауда қай әрекет дұрыс?",
      a:"Тақырып пен идеяны ажырату",
      options:[
        "Тақырып пен идеяны ажырату",
        "Авторды елемеу",
        "Кейіпкерді шатастыру",
        "Мәтінді өзгертуді талап ету"
      ]
    },
    {
      q:"Шығарманы қорытындылауда не қажет?",
      a:"Негізгі ойды дәлелдеу",
      options:[
        "Негізгі ойды дәлелдеу",
        "Мәтіннен алшақ кету",
        "Тек бір сөз жазу",
        "Кездейсоқ ақпарат қолдану"
      ]
    }
  ];

  questions[0].options.sort();
  questions[1].options.sort();
  questions[2].options.sort();

  return questions;
}

function renderQuiz() {
  const x=activeLesson;
  const questions=quizQuestions(x);
  const counts=teamCounts();

  $("#scoreGrid").innerHTML=scores.map((s,i)=>`
    <div class="team">
      <span>${i+1}-команда (${counts[i]} оқушы)</span>
      <strong>${s}</strong>
      <button class="btn" data-add="${i}">+10</button>
    </div>
  `).join("");

  $$("[data-add]").forEach(b=>b.onclick=()=>{
    scores[Number(b.dataset.add)]+=10;
    renderQuiz();
  });

  $("#teamSelect").innerHTML=[0,1,2].map(i=>`
    <button class="btn"
      data-team="${i}"
      style="margin:5px;${i===selectedTeam?'background:#98692e':''}">
      ${i+1}-команда
    </button>
  `).join("");

  $$("[data-team]").forEach(b=>b.onclick=()=>{
    selectedTeam=Number(b.dataset.team);
    renderQuiz();
  });

  if (quizNumber>=questions.length) {
    $("#quizBox").innerHTML=`
      <h2>Ойын аяқталды!</h2>
      <p>Барлығы 12 сұрақ орындалды.</p>
      <button class="btn" id="restartQuiz">Қайта бастау</button>`;
    $("#restartQuiz").onclick=()=>{
      quizNumber=0;scores=[0,0,0];renderQuiz();
    };
    return;
  }

  const q=questions[quizNumber];

  $("#quizBox").innerHTML=`
    <h2>${quizNumber+1}/12. ${escapeHTML(q.q)}</h2>
    <div id="answers"></div>
    <p id="answerInfo"></p>
    <button class="btn primary" id="nextQuestion"
      style="display:none">Келесі сұрақ →</button>
  `;

  $("#answers").innerHTML=q.options.map((a,i)=>`
    <button class="btn"
      data-answer="${i}"
      style="display:block;width:100%;text-align:left;margin:10px 0">
      ${escapeHTML(a)}
    </button>
  `).join("");

  $$("[data-answer]").forEach(button=>button.onclick=()=>{
    const answer=q.options[Number(button.dataset.answer)];
    const correct=answer===q.a;

    if (correct) scores[selectedTeam]+=10;

    $("#answerInfo").textContent=correct
      ?"✅ Дұрыс! Командаға 10 ұпай."
      :"❌ Қате. Дұрыс жауап: "+q.a;

    $$("[data-answer]").forEach(b=>b.disabled=true);

    // Жауап берілгеннен кейін кезек автоматты ауысады.
    selectedTeam=(selectedTeam+1)%3;

    const teamButtons=$$("[data-team]");
    teamButtons.forEach(b=>{
      const active=Number(b.dataset.team)===selectedTeam;
      b.style.background=active?"#98692e":"#294d73";
    });

    const info=$("#answerInfo");
    if(info) {
      const notice=document.createElement("div");
      notice.style.cssText=
        "margin-top:16px;padding:16px;border-radius:14px;" +
        "background:#174c47;color:#afffe4;font-size:25px;font-weight:900";
      notice.textContent="Келесі кезек: "+(selectedTeam+1)+"-команда";
      info.after(notice);
    }
    $("#nextQuestion").style.display="inline-block";
    $("#scoreGrid").innerHTML=scores.map((s,i)=>`
      <div class="team">${i+1}-команда<strong>${s}</strong></div>
    `).join("");
  });

  $("#nextQuestion").onclick=()=>{
    quizNumber++;
    renderQuiz();
  };
}

function showPage(n) {
  currentPage=Math.max(0,Math.min(pageNames.length-1,n));

  $$(".slide").forEach((el,i)=>
    el.classList.toggle("active",i===currentPage)
  );

  $$(".nav-btn").forEach((el,i)=>
    el.classList.toggle("active",i===currentPage)
  );

  $("#counter").textContent=(currentPage+1)+" / "+pageNames.length;
  $("#leftPrev").disabled=currentPage===0;
  $("#leftNext").disabled=currentPage===pageNames.length-1;
  $("#prev").disabled=currentPage===0;
  $("#next").disabled=currentPage===pageNames.length-1;

  if (currentPage===8) renderQuiz();
  if ([0,1,2,3,4,5,6,7,9,10].includes(currentPage)) loadPhotosForSlide(currentPage);

  window.scrollTo(0,0);
}

function toggleTimer() {
  timerRunning=!timerRunning;
  $("#timerButton").textContent=timerRunning?"⏸ Тоқтату":"▶ Бастау";

  if (timerRunning && !timerInterval) {
    timerInterval=setInterval(()=>{
      if (!timerRunning) return;
      remaining=Math.max(0,remaining-1);
      updateTimer();
      if (remaining===0) {
        timerRunning=false;
        $("#timerButton").textContent="▶ Бастау";
      }
    },1000);
  }
}

function updateTimer() {
  const m=String(Math.floor(remaining/60)).padStart(2,"0");
  const s=String(remaining%60).padStart(2,"0");
  $("#timer").textContent=m+":"+s;
}

/* Wikimedia Commons — фото іздеу.
   Нәтижелерді мұғалім тақырыпқа сәйкестігін қарап тексереді. */
const photoCache={};

async function loadPhotosForSlide(page) {
  const container=$(`#slide${page} .photo-grid`);
  if (!container || container.dataset.loaded) return;

  container.dataset.loaded="1";
  container.innerHTML="<p>🖼️ Суреттер ізделуде...</p>";

  const x=activeLesson;
  const query=(page===1?x.author:x.title)+" "+(page===1?"portrait":"literature");

  try {
    const url="https://commons.wikimedia.org/w/api.php"+
      "?action=query&format=json&origin=*"+
      "&generator=search&gsrnamespace=6&gsrlimit=12"+
      "&gsrsearch="+encodeURIComponent(query)+
      "&prop=imageinfo&iiprop=url%7Cmime&iiurlwidth=900";

    const response=await fetch(url);
    if(!response.ok) throw Error("Сурет сервисі жауап бермеді");
    const data=await response.json();

    const pages=Object.values(data.query?.pages||{})
      .filter(p=>p.imageinfo?.[0]?.thumburl)
      .filter(p=>p.imageinfo[0].mime?.startsWith("image/"))
      .slice(0,4);

    if (!pages.length) throw Error("Сурет табылмады");

    container.innerHTML=pages.map(p=>`
      <figure>
        <img loading="lazy"
          src="${escapeHTML(p.imageinfo[0].thumburl)}"
          alt="${escapeHTML(p.title)}">
        <figcaption>
          ${escapeHTML(p.title)}
          <a target="_blank" rel="noopener noreferrer"
            href="${escapeHTML(p.imageinfo[0].descriptionurl||"https://commons.wikimedia.org/")}">
            Дереккөзі және лицензиясы
          </a>
        </figcaption>
      </figure>`).join("");
  } catch(e) {
    container.innerHTML=`
      <p style="font-size:17px;color:#b6d7f2">
        Сурет табылмады немесе интернетке қосылу мүмкін емес.
        Сабақтың негізгі мазмұны жұмысын жалғастырады.
      </p>`;
  }
}

/* Интерактивті тақта */
let drawColor="#111111";
let drawWidth=4;
let drawing=false;
let boardHistory=[];

function setupBoard() {
  const canvas=$("#drawBoard");
  boardCtx=canvas.getContext("2d");

  $("#pen").onclick=()=>drawColor=$("#drawColor").value;
  $("#eraser").onclick=()=>drawColor="#ffffff";
  $("#drawColor").oninput=e=>drawColor=e.target.value;
  $("#drawWidth").oninput=e=>drawWidth=Number(e.target.value);

  $("#clearBoard").onclick=()=>{
    snapshotBoard();
    boardCtx.fillStyle="#ffffff";
    boardCtx.fillRect(0,0,canvas.width,canvas.height);
  };

  $("#undo").onclick=()=>{
    if (!boardHistory.length) return;
    const image=new Image();
    image.onload=()=>{
      boardCtx.clearRect(0,0,canvas.width,canvas.height);
      boardCtx.drawImage(image,0,0);
    };
    image.src=boardHistory.pop();
  };

  $("#saveBoard").onclick=()=>{
    const a=document.createElement("a");
    a.href=canvas.toDataURL("image/png");
    a.download="QAZAQ_ADEBIETI_BOARD.png";
    a.click();
  };

  function point(e) {
    const r=canvas.getBoundingClientRect();
    return {
      x:(e.clientX-r.left)*canvas.width/r.width,
      y:(e.clientY-r.top)*canvas.height/r.height
    };
  }

  canvas.addEventListener("pointerdown",e=>{
    e.preventDefault();
    snapshotBoard();
    drawing=true;
    canvas.setPointerCapture(e.pointerId);
    const p=point(e);
    boardCtx.beginPath();
    boardCtx.moveTo(p.x,p.y);
    boardCtx.lineTo(p.x,p.y);
    boardCtx.strokeStyle=drawColor;
    boardCtx.lineWidth=drawWidth;
    boardCtx.lineCap="round";
    boardCtx.lineJoin="round";
    boardCtx.stroke();
  });

  canvas.addEventListener("pointermove",e=>{
    if(!drawing) return;
    const p=point(e);
    boardCtx.strokeStyle=drawColor;
    boardCtx.lineWidth=drawWidth;
    boardCtx.lineTo(p.x,p.y);
    boardCtx.stroke();
  });

  canvas.addEventListener("pointerup",()=>drawing=false);
  canvas.addEventListener("pointercancel",()=>drawing=false);
}

function snapshotBoard() {
  const canvas=$("#drawBoard");
  if (!canvas.width || !canvas.height) return;
  boardHistory.push(canvas.toDataURL("image/png"));
  if(boardHistory.length>20) boardHistory.shift();
}

function resizeBoard() {
  const canvas=$("#drawBoard");
  const rect=canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;

  const previous=document.createElement("canvas");
  previous.width=canvas.width||1;
  previous.height=canvas.height||1;
  previous.getContext("2d").drawImage(canvas,0,0);

  canvas.width=Math.round(rect.width);
  canvas.height=Math.round(rect.height);

  boardCtx.fillStyle="#ffffff";
  boardCtx.fillRect(0,0,canvas.width,canvas.height);
  boardCtx.drawImage(previous,0,0);
}

function openBoard() {
  $("#boardModal").classList.add("open");
  document.body.style.overflow="hidden";
  requestAnimationFrame(resizeBoard);
}

function closeBoard() {
  $("#boardModal").classList.remove("open");
  document.body.style.overflow="";
}

document.addEventListener("keydown",e=>{
  if(e.key==="Escape" && $("#boardModal")?.classList.contains("open")) {
    closeBoard();
  }
});

window.addEventListener("resize",()=>{
  if($("#boardModal")?.classList.contains("open")) resizeBoard();
});

document.addEventListener("DOMContentLoaded",()=>{
  const id=document.body.dataset.lesson;
  if (id) {
    const x=lookup(id);
    if(x) renderLesson(x);
  } else {
    home();
  }
});