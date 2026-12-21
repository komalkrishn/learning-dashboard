import rawLessons from '@/data/lessons.json';
import stages from '@/data/curriculum.json';
import type {Lesson} from '@/data/types';
export {stages};
const lookup=new Map((rawLessons as Lesson[]).map(lesson=>[lesson.id,lesson]));
export const orderedLessons:Lesson[]=stages.flatMap(stage=>stage.lessonIds.map(id=>lookup.get(id)!));
export function stageFor(id:string){return stages.find(stage=>stage.lessonIds.includes(id))!;}
