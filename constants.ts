
import { Book } from './types';

export const INITIAL_BOOK_DATA: Book = {
  title: "华阳县志",
  edition: "嘉庆版",
  volumes: [
    {
      id: "v1",
      volumeNumber: 1,
      title: "卷一 · 舆地志上",
      sections: [
        {
          id: "s1-1",
          title: "星野",
          original: "<p class='text-center text-xl font-bold'>星野</p><p>华阳之境，在天为鹑首之次，星为井鬼。古之分野，其说不一...</p>",
          translation: "<p>华阳县的区域，在天象上属于鹑首之星次，对应的星宿是井宿和鬼宿...</p>",
          notes: "<p>【1】鹑首：古代星次名。<br>【2】分野：古代将天上星宿与地上州国对应。</p>"
        },
        {
          id: "s1-2",
          title: "建置沿革",
          original: "<p>华阳本古蜀地。秦灭蜀，置蜀郡。汉因之。公孙述据蜀，改益州...</p>",
          translation: "<p>华阳原本是古代蜀国的土地。秦国灭掉蜀国后，设置了蜀郡...</p>",
          notes: "<p>【1】公孙述：东汉末割据四川的将领。</p>"
        }
      ],
      appendices: []
    }
  ]
};

export const ADMIN_PASSWORD = "admin"; // In a real app, this would be hashed and handled by a backend
