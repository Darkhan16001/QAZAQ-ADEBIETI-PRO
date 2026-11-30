"use strict";

/*
  Суреттер Wikimedia Commons API арқылы ізделеді.
  Көрсетілген әр файлдың дереккөзіне сілтеме бар.
  Интернет керек.
*/

const LIT_PHOTO_SEARCH = {
  "Абай Құнанбайұлы":"Abai Kunanbaev",
  "Медеу Сәрсеке":"Medeu Sarseke",
  "Айгүл Кемелбаева":"Aigul Kemelbayeva",
  "Талап Сұлтанбеков":"Talap Sultanbekov",
  "Оразақын Асқар":"Orazakyn Askar",
  "Шерхан Мұртаза":"Sherkhan Murtaza",
  "Жәркен Бөдешұлы":"Zharken Bodesh",
  "Оралхан Бөкей":"Oralkhan Bokei",
  "Жарасқан Әбдірашев":"Zharaskan Abdirashev",
  "Баққожа Мұқай":"Bakkhozha Mukai",
  "Мұхтызар Төлекұлы Титақов":"Мұхтызар Төлекұлы Титақов",
  "Ерболат Әбікенұлы":"Ерболат Әбікенұлы",
  "Лира Қоныс":"Лира Қоныс",
  "Мұхтар Әуезов":"Mukhtar Auezov",
  "Қадыр Мырза Әлі":"Kadyr Myrza Ali",
  "Ахмет Байтұрсынұлы":"Akhmet Baitursynuly",
  "Сұлтанәлі Балғабаев":"Сұлтанәлі Балғабаев"
};

const LIT_PHOTO_CACHE = new Map();

function litSafe(value) {
  return String(value ?? "").replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",
    '"':"&quot;","'":"&#39;"
  })[c]);
}

async function litSearchCommons(query) {
  if(LIT_PHOTO_CACHE.has(query)) {
    return LIT_PHOTO_CACHE.get(query);
  }

  const url="https://commons.wikimedia.org/w/api.php"+
    "?action=query&format=json&origin=*"+
    "&generator=search"+
    "&gsrnamespace=6"+
    "&gsrlimit=12"+
    "&gsrsearch="+encodeURIComponent(query)+
    "&prop=imageinfo"+
    "&iiprop=url%7Cmime"+
    "&iiurlwidth=850";

  const response=await fetch(url);

  if(!response.ok) {
    throw new Error("Commons жауап бермеді");
  }

  const data=await response.json();

  const items=Object.values(data.query?.pages||{})
    .filter(p=>p.imageinfo?.[0]?.thumburl)
    .filter(p=>p.imageinfo[0].mime?.startsWith("image/"))
    .filter(p=>!/\.(svg|gif)$/i.test(p.title))
    .map(p=>({
      name:p.title.replace(/^File:/,""),
      src:p.imageinfo[0].thumburl,
      url:p.imageinfo[0].descriptionurl ||
        "https://commons.wikimedia.org/wiki/"+encodeURIComponent(p.title)
    }));

  LIT_PHOTO_CACHE.set(query,items);

  return items;
}

async function litFindPhotos(lesson,page) {
  const alias=LIT_PHOTO_SEARCH[lesson.author]||lesson.author;

  // Нақты белгілі тарихи портрет — Абай.
  const fixed=[];

  if(lesson.author==="Абай Құнанбайұлы") {
    fixed.push({
      name:"Абай Құнанбайұлының тарихи фотосуреті",
      src:"https://commons.wikimedia.org/wiki/Special:FilePath/Abai_Kunanbaev.jpg?width=850",
      url:"https://commons.wikimedia.org/wiki/File:Abai_Kunanbaev.jpg"
    });
  }

  let queries=[];

  if(page===1) {
    queries=[alias,lesson.author];
  } else {
    queries=[lesson.title,alias,lesson.author];
  }

  const found=[...fixed];

  for(const query of [...new Set(queries)]) {
    if(found.length>=3) break;

    try {
      const results=await litSearchCommons(query);

      for(const item of results) {
        if(found.length>=3) break;

        const same=found.some(p=>p.url===item.url);
        if(!same) found.push(item);
      }
    } catch(error) {
      console.warn("Фото іздеу:",query,error);
    }
  }

  return found.slice(0,3);
}

async function litPhotoPage(page) {
  const slide=document.getElementById("slide"+page);
  if(!slide || !activeLesson) return;

  let container=slide.querySelector(".photo-grid");

  if(!container) {
    container=document.createElement("div");
    container.className="photo-grid";
    slide.appendChild(container);
  }

  if(container.dataset.photoState) return;

  container.dataset.photoState="loading";
  container.innerHTML=`
    <p class="photo-status">
      🖼️ ${litSafe(activeLesson.author)} —
      суреттер жүктелуде...
    </p>`;

  const photos=await litFindPhotos(activeLesson,page);

  // Сабақ ауысса ескі сұраудың нәтижесін көрсетпеу.
  if(!document.contains(container)) return;

  if(!photos.length) {
    container.dataset.photoState="empty";
    container.innerHTML=`
      <p class="photo-status">
        Осы тақырыпқа сәйкес ашық лицензиялы сурет
        табылмады. Қатысы жоқ сурет қолданылмайды.
      </p>`;
    return;
  }

  container.dataset.photoState="ready";

  container.innerHTML=photos.map(p=>`
    <figure class="lit-photo">
      <img
        src="${litSafe(p.src)}"
        alt="${litSafe(p.name)}"
        loading="lazy"
        referrerpolicy="no-referrer">
      <figcaption>
        ${litSafe(p.name)}
        <a href="${litSafe(p.url)}"
           target="_blank"
           rel="noopener noreferrer">
          Дереккөзі мен лицензиясы
        </a>
      </figcaption>
    </figure>
  `).join("");
}

// Бұрынғы қарапайым фото іздеу жүйесін ауыстыру.
loadPhotosForSlide=litPhotoPage;

document.addEventListener("DOMContentLoaded",()=>{
  const extraPages=[6,7,9,10];

  extraPages.forEach(page=>{
    const slide=document.getElementById("slide"+page);
    if(!slide) return;

    if(!slide.querySelector(".photo-grid")) {
      const container=document.createElement("div");
      container.className="photo-grid";
      slide.appendChild(container);
    }
  });
});