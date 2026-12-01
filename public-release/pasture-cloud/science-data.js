import {PASSAGES,passageAt} from './culture-timeline.js';
// Public learning text: scientific statements and original storytelling are explicit.
export const SOURCES = {
 sheepBreed:{name:'国家家养动物种质资源库《扎什加羊》',url:'https://www.cdad-is.org.cn/admin/Commdscribe/view2?id=5273'},
 sheepResearch:{name:'青海省科技厅 · 曲麻莱县畜牧业种质资源调研',url:'https://www.most.gov.cn/dfkj/qh/zxdt/202206/t20220615_181134.html'},
 leopardSurvey:{name:'中国科学院西北高原生物研究所 · 曲麻莱的红外相机监测',url:'https://www.nwipb.cas.cn/xwzx/mtsm/202104/t20210402_5989280.html'},
 leopardSpots:{name:'Snow Leopard Trust · 用照片中的斑纹辨认雪豹',url:'https://snowleopard.org/our-work/research/research-tools/'},
 riverVisit:{name:'新华社 · 约古宗列曲：沿着黄河正源的文明溯流',url:'https://app.xinhuanet.com/news/article.html?articleId=ead1f952fe957eec8c0ce0361991ef37'},
 riverPulse:{name:'新华社 · 寻源昆仑｜触摸母亲河的最初脉搏',url:'https://app.xinhuanet.com/news/article.html?articleId=38d4eea5bbf1750293a3b843ed3c3620'},
 patrol:{name:'国家林草局转载《人民日报》 · 牧民当上生态管护员',url:'https://www.forestry.gov.cn/c/www/dfdt/581500.jhtml'},
 river: {name:'新华社／国家林草局 · 黄河源头的生态保护',url:'https://www.forestry.gov.cn/c/www/ggzyxx/524452.jhtml'},
 dew: {name:'中国天气网 · 露和霜的区别',url:'https://www.weather.com.cn/tianjin/tqyw/09/3491865.shtml'},
 roots: {name:'美国植物园 · 土壤、植物与水',url:'https://www.usbg.gov/sites/default/files/images/water_science_page.pdf'},
 wool: {name:'青海新闻网《非遗织就曲麻莱藏家新生活》',url:'https://www.qhnews.com/newscenter/system/2022/08/07/013615070.shtml'},
 songya: {name:'曲麻莱手艺人松牙与当地编织用品',url:'https://www.qhzaixian.com/content/667e7db527a54f3e50ac7d02.html'},
 saddleFelt: {name:'中国非遗数字博物馆，毡制鞍垫的用途',url:'https://www.ihchina.cn/project_details/14484/'},
 horseEpic: {name:'中国社会科学网《马背藏戏：从〈格萨尔〉史诗到藏戏演述形态》',url:'https://www.cssn.cn/ztzl/ztzl_skwzg/ggfy/jyyj/ktct/202304/t20230423_5624036.shtml'},
 horseStudy: {name:'中国藏学研究中心 · 《格萨尔》史诗研究',url:'https://www.tibetology.ac.cn/2022-05/28/content_41986003.htm'},
 horse: {name:'中新网《格萨尔赛马称王登基台黄河源头亮相》',url:'https://www.chinanews.com/cul/2016/07-18/7943603.shtml'},
 cloud: {name:'USGS 水科学学校 · 凝结与云',url:'https://www.usgs.gov/water-science-school/science/condensation-and-water-cycle?page=1'},
 snowGrowth:{name:'英国气象局 · 雪晶生长与雪花形成',url:'https://weather.metoffice.gov.uk/learn-about/weather/types-of-weather/snow/snowflake'},
 deposition:{name:'NOAA · 雪与其他冰态降水',url:'https://www.nssl.noaa.gov/education/svrwx101/hail/types/'},
 snow: {name:'中国科学院地球环境研究所 · 雪的形成',url:'https://www.ieexa.cas.cn/kp/dkpdt/201902/t20190202_5839925.html'},
 melt: {name:'USGS 水科学学校 · 积雪融水',url:'https://www.usgs.gov/water-science-school/science/snowmelt-runoff-and-water-cycle'},
 cycle: {name:'NOAA · 水循环',url:'https://www.noaa.gov/education/resource-collections/freshwater/water-cycle'}
};
// Local reading at the prepared snow gesture; existing nine cards stay unchanged.
export const SNOWFALL_TOPIC = {
 id:'snowfall',tag:'云中 · 化雪',title:'云里的雪花是怎么长大的？',
 short:'在很冷的云里，看不见的水汽可以直接变成冰，让小冰晶慢慢长大。有些冰晶还会碰在一起，结成一片雪花。',
 detail:'',ask:'',boundary:'',sources:['deposition'],game:null
};
export const LEOPARD_TOPIC = {
 id:'leopard',tag:'曲麻莱 · 雪豹',title:'雪豹·雪山之王',opening:'没见到雪豹，怎么知道它来过？',
 short:'在曲麻莱，工作人员会把红外相机留在野外。雪豹从镜头前经过时，相机就可能自动拍下它。等工作人员回来查看照片，就能知道它来过。',
 detail:'照片还留下了另一个线索。每只雪豹身上的斑纹都不一样。再拍到雪豹时，研究人员可以把两张照片放在一起，对照同一侧身体上的斑纹，辨认是不是同一只。',
 boundary:'故事里，小玛曲和伙伴顺着细流，看见雪豹站在对岸的溪石上。它身上的蓝色花纹是本作的角色设计。',
 sources:['leopardSurvey','leopardSpots'],game:null
};
export const TOPICS = [
 {id:'source',tag:'曲麻莱 · 河源',title:'草原里的黄河',opening:'为什么来看黄河，先看到的却是草地？',short:'这里是曲麻莱的约古宗列。黄河源头的水流还细，顺着地势较低的地方流过草地。往下游去，还有其他溪流、河流汇进来。',detail:'新华社随科考队探访的报道介绍，当地藏族群众依据这里的地形，用“炒青稞的锅”这个形象的名字称呼约古宗列曲。远看是开阔的草地，地面仍有高低，水会向低处流。这个比喻帮助我们理解地形，不表示盆地盛满了水，也不是黄河形成的原因。河源保护区域的进入与活动须遵守当地规定。',ask:'和孩子一起看看：草地之间，细流经过了哪些较低的地方？',boundary:'这幅河源插画依据地方资料创作，并非实测水系图或游览路线。',sources:['riverVisit','riverPulse','river'],game:null},
 {id:'dew',tag:'清晨 · 露珠',title:'没下雨，叶子上怎么有水？',short:'清晨，草叶上挂着一颗小水珠。它是从哪里来的？',detail:'空气里本来就有看不见的水汽。夜里，草叶凉下来。叶面够凉时，靠近它的水汽就能凝结成小水珠。这就是露。露直接长在叶面上，雨滴则是从云里落下来的。',ask:'下次拿到一杯冰水，看看杯子外面会不会也出现小水珠。',boundary:'说明：小玛曲是故事里会说话的一颗露珠。',sources:['dew','cycle'],game:null},
 {id:'roots',tag:'草甸 · 滋养',title:'小芽是从哪里喝到水的？',short:'水到了小芽旁边，接下来的路藏在泥土里。',detail:'看看小玛曲钻进去的那道缝。有些水会沿地面流走，有些会渗进土粒之间的空隙。小芽的根就伸在这些泥土里。根从周围的土壤吸收水分，水再沿着植物体内的通道到达茎和叶。',ask:'回想刚才那一幕。水先到了哪里？又是从哪里进到小芽身体里的？',boundary:'说明：小玛曲钻进土缝和根发亮是故事里的表现。真实的小芽长大还需要光、空气、养分和时间。',sources:['roots','cycle'],game:'water'},
 LEOPARD_TOPIC,
 {id:'sheep',tag:'曲麻莱 · 扎什加羊',title:'扎什加羊',opening:'有角的羊一定是公羊吗？',short:'在扎什加羊里，公羊和母羊都长角。',detail:'有些羊的角上还能看到深浅相间的条纹。扎什加羊是曲麻莱牧区的一种绵羊。在曲麻莱的麻多乡，人们还专门繁育这种羊。',ask:'',boundary:'',sources:['sheepBreed','sheepResearch'],game:null},
 {id:'life',tag:'曲麻莱 · 牧野生活',title:'牧人的毛袋和马毡',opening:'为什么一个要系紧，一个要铺平？',short:'故事里，牧人用手把松散的毛捻成线。到了帐门口，袋身已经织好了。故事里，线团被收进毛袋，袋口再系紧。这样一来，拿起袋子时，线团就不容易滚出来。在曲麻莱，手艺人还做专门装糌粑的袋子。糌粑是用炒熟的青稞磨成的粉。',detail:'再看马背上那块毡。骑马前，先把马毡铺平，再把马鞍放上去。这样，马背和马鞍之间就多了一层垫子。',ask:'故事里，一双手把袋口收紧，另一双手把毡边铺平。你能在插画中找到马背上的毡吗？',boundary:'你在网页里做的系结动作，是为故事简化的操作。马毡画面为作品示意，并非当地器具的实物复原。',sources:['wool','songya','saddleFelt'],game:'meadow'},
 {id:'horse',tag:'曲麻莱 · 赛马文化',title:'扎加滩上的赛马故事',opening:'为什么草滩上有一座石台？',short:'在藏族史诗《格萨尔》里，少年觉如上山寻马，骑着得来的马参加比赛。他赢了，从此成为岭国的格萨尔王。这段故事叫「赛马称王」。',detail:'曲麻莱麻多乡的扎加滩有一座石台。当地人把它和史诗里的故事联系起来，也在一些节庆里用赛马纪念这个故事。很久以前讲起的那场赛马，今天仍有人骑着马来纪念。',ask:'',boundary:'等你再听见马蹄声，可以想想刚才的扎加滩。接下来，故事里的神驹会陪小玛曲踏上云路。这是《黄河从这里出发》为它写的一段新旅程。',sources:['horseEpic','horse'],game:null},
 {id:'horse-spirit',tag:'角色 · 神驹',title:'神驹·江噶佩布',short:'江噶佩布是藏族史诗《格萨尔》中格萨尔王的坐骑。',detail:'在曲麻莱麻多乡的扎加滩，当地人把草滩上的石台与「赛马称王」的故事联系起来。',ask:'',boundary:'在《黄河从这里出发》里，神驹用蹄声回应小玛曲，陪它踏上云路。这段相遇是我们为河源故事创作的。',sources:['horseStudy','horse'],game:null},
 {id:'cloud',tag:'天空 · 水的变化',title:'刚才还透亮的天空，怎么多了一小片云？',short:'托起风纹时，看看小玛曲身边。原本透亮的地方，慢慢有了一层薄云。',detail:'湿润的空气上升时通常会冷却。冷到合适的程度，一部分看不见的水汽会凝结成许多小水滴。小水滴聚在一起，我们就看见了云。有些云里也有冰晶。',ask:'再把风纹带回较暖的地方，看看云有什么变化。小水滴可以蒸发，重新成为看不见的水汽。云变淡了，水还在空气里。',boundary:'说明：风纹代表空气在移动。这里把湿度、温度等条件做了简化，方便观察成云和散云。',sources:['cloud','cycle'],game:'cloud'},
 {id:'snow',tag:'玉珠峰 · 雪的等待',title:'雪落到山上以后，水去了哪里？',short:'跟着小玛曲往云深处看。足够冷的云里可以形成细小的冰晶。看不见的水汽能直接变成冰，添在冰晶上，让冰晶慢慢长大。有些冰晶还会碰在一起，结成雪花，飘落下来。',detail:'再看看玉珠峰的山坡。雪落到地面后，可以先积在山上。等天气暖起来，积雪融成水，一部分流进溪沟，一部分渗进泥土。水在山上停了一阵，后来又继续往前走。',ask:'',boundary:'说明：小玛曲化雪、雪之灵和山上的纹样属于寓言。玉珠峰和约古宗列在作品里是两个地点，画面呈现的是水的变化与旅程。',sources:['snowGrowth','deposition','snow','melt'],game:null},
 {id:'cycle',tag:'源流 · 生命相续',title:'一滴水，后来还能去哪儿？',short:'回想一路上见过的水。有的渗进泥土，被草根吸收。有的积在山上，等天气暖了再融化。有的汇进溪流，有的蒸发成水汽，回到空气里。',detail:'每滴水遇到的地方不同，走的路也会不同。你现在看见的这道细流，往后还可能遇到别的水，一起流向更远的地方。',ask:'新小玛曲身上留着山的纹样。它继承的是上一代滋养大地的愿望。自然里的水也会继续旅行，时而是水滴，时而是冰雪，时而是看不见的水汽。',boundary:'',sources:['cycle','melt'],game:'cloud'},
 {id:'patrol',tag:'曲麻莱 · 生态管护',title:'有了照片，为什么还要记一笔？',short:'野外的红外相机能拍下经过的动物。照片能留住动物经过的那一刻。记下哪天拍的、在哪里拍的，以后才知道该拿哪一份记录来比。',detail:'看镜头里的两位巡护员。一位翻看照片，另一位对照记录本。下次再到同一个地方，他们就可以翻回这一页，看看和上次相比，有什么变了。',ask:'',boundary:'在曲麻莱巴干乡麻秀村，管护员也会带着望远镜和相机巡护，留意并记录沿途看到的动植物。2024年的报道提到，村里计划购置红外相机。片尾两位同事的故事取材于当地巡护工作，画面中的照片和记录为剧情示意。',sources:['patrol','leopardSpots'],game:null}
];
export function topicAt(time){
 const patrol=passageAt(time);
 if(patrol?.id==='inheritance'&&patrol.elapsed>=8.5)return 'patrol';
 if(passageAt(time)?.id==='snow-formation')return 'snow';
 // Shift existing topic boundaries with the added cloud close-up.
 const formation=PASSAGES.find(p=>p.id==='snow-formation');
 if(time>=formation.end)time-=formation.duration;
 if(time<26)return 'source';if(time<42)return 'dew';if(time<94)return 'roots';
 if(time<161)return 'life';if(time<198)return 'horse';if(time<218)return 'cloud';
 if(time<286)return 'snow';return 'cycle';
}
export const GAME_NAMES={water:'给小芽送水',meadow:'牧野里的联系',cloud:'陪小玛曲升入云中'};
const DIRECTIONS=[[-1,0],[0,1],[1,0],[0,-1]];
// Pipe puzzle: only mutually connected ports transmit water. No diagonal jumps.
export const WATER_LAYOUT=[
 {ports:[0,1],turn:2},{ports:[1,3],turn:1},{ports:[2,3],turn:2},{ports:[0,2],turn:0},
 {ports:[0,2],turn:1},{ports:[1,2],turn:2},{ports:[0,3],turn:1},{ports:[0,2],turn:1},
 {ports:[1,2],turn:2},{ports:[0,3],turn:2},{ports:[1,2],turn:1},{ports:[2,3],turn:3},
 {ports:[0,1],turn:1},{ports:[1,3],turn:1},{ports:[0,3],turn:2},{ports:[0,2],turn:1}
];
export function tilePorts(tile){return tile.ports.map(p=>(p+tile.turn)%4);}
export function waterReach(tiles){
 if(!tiles||tiles.length!==16||!tilePorts(tiles[0]).includes(0))return {wet:[],won:false};
 const wet=new Set([0]),queue=[0];
 for(let q=0;q<queue.length;q++){
  const i=queue[q],r=Math.floor(i/4),c=i%4;
  for(const d of tilePorts(tiles[i])){const [dr,dc]=DIRECTIONS[d],nr=r+dr,nc=c+dc;
   if(nr<0||nr>3||nc<0||nc>3)continue;const j=nr*4+nc;
   if(!wet.has(j)&&tilePorts(tiles[j]).includes((d+2)%4)){wet.add(j);queue.push(j);}
  }
 }
 return {wet:[...wet],won:wet.has(15)&&tilePorts(tiles[15]).includes(2)};
}
export const MEADOW_CARDS=[{id:'water',name:'水',verb:'滋养',icon:'drop'}, {id:'grass',name:'草场',verb:'养育',icon:'grass'}, {id:'sheep',name:'羊',verb:'提供毛纤维',icon:'sheep'}, {id:'wool',name:'羊毛与毛线',verb:'经人加工',icon:'yarn'}, {id:'bag',name:'毛织用品',verb:'',icon:'bag'}];
export function meadowCorrect(ids){return ids.length===5&&MEADOW_CARDS.every((card,i)=>ids[i]===card.id);}
export function cloudCondition(moisture,cooling){
 const m=Math.max(0,Math.min(100,Number(moisture)||0)),c=Math.max(0,Math.min(100,Number(cooling)||0));
 const density=Math.max(0,Math.min(1,(m+c-105)/65));
 return {density,visible:density>.12,reason:m<35?'dry':c<35?'warm':'forming'};
}
