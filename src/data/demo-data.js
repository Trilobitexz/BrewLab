export const initialBeans=[
 {id:'b1',name:'衣索比亞 谷吉・烏拉嘎',roaster:'山嶼咖啡',origin:'衣索比亞・谷吉',process:'日曬',roastLevel:'淺焙',roastDate:'2026-11-12',flavorNotes:'水蜜桃、茉莉、莓果',note:'花香清晰，尾韻甜。'},
 {id:'b2',name:'哥倫比亞 粉紅波旁',roaster:'山嶼咖啡',origin:'哥倫比亞・慧蘭',process:'水洗',roastLevel:'淺中焙',roastDate:'2026-11-08',flavorNotes:'紅蘋果、焦糖、柑橘',note:''},
 {id:'b3',name:'肯亞 AA 涅里',roaster:'島上烘焙',origin:'肯亞・涅里',process:'水洗',roastLevel:'淺焙',roastDate:'2026-10-30',flavorNotes:'黑醋栗、葡萄柚',note:''}
];
export const initialRecipes=[
 {id:'r1',name:'清透明亮・V60',beanId:'b1',dose:15,water:240,temp:92,grinder:'',grind:'24 格',dripper:'Hario V60',time:165},
 {id:'r2',name:'甜感平衡・平底濾杯',beanId:'',dose:18,water:270,temp:90,grinder:'',grind:'26 格',dripper:'Kalita Wave',time:180},
 {id:'r3',name:'日常手沖・V60',beanId:'',dose:15,water:225,temp:91,grinder:'',grind:'中細',dripper:'Hario V60',time:150}
];
const ago=n=>{let d=new Date();d.setDate(d.getDate()-n);return d.toISOString()};
export const initialBrews=[
 {id:'x1',beanId:'b1',beanName:'衣索比亞 谷吉・烏拉嘎',date:ago(0),dose:15,water:240,temp:92,grinder:'',grind:'24 格',dripper:'Hario V60',time:168,rating:5,acidity:4,sweetness:5,bitterness:1,body:3,tags:['水蜜桃','茉莉'],note:'甜感很乾淨，尾段稍微收水。'},
 {id:'x2',beanId:'b2',beanName:'哥倫比亞 粉紅波旁',date:ago(2),dose:18,water:270,temp:91,grinder:'',grind:'25 格',dripper:'Kalita Wave',time:176,rating:4,acidity:3,sweetness:4,bitterness:2,body:4,tags:['紅蘋果','焦糖'],note:'口感圓潤，溫度下降後甜感更明顯。'},
 {id:'x3',beanId:'b1',beanName:'衣索比亞 谷吉・烏拉嘎',date:ago(5),dose:15,water:240,temp:94,grinder:'',grind:'23 格',dripper:'Hario V60',time:154,rating:3,acidity:4,sweetness:2,bitterness:3,body:2,tags:['柑橘'],note:'偏尖酸，下一次降低水溫。'},
 {id:'x4',beanId:'b3',beanName:'肯亞 AA 涅里',date:ago(9),dose:16,water:256,temp:93,grinder:'',grind:'中細',dripper:'Origami',time:171,rating:4,acidity:4,sweetness:3,bitterness:2,body:3,tags:['黑醋栗','葡萄柚'],note:''}
];
