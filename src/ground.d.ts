type Point={x:number;y:number};
/** 五個互動點；x、y 為資料庫座標（人物站立的位置）。 */
export const spots:({name:string}&Point)[];
/** 場景內固定站位，皆為資料庫座標；queue(0) 是第一個排隊的人。 */
export const places:{spawn:Point;hutDoor:Point;queue:(index:number)=>Point};
/** 進場位置（資料庫座標）：隨機散在廣場上。 */
export function spawnPoint(random?:()=>number):Point;
