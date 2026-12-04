import { CODIFIER_PART_1 } from './codifierPart1';
import { CODIFIER_PART_2 } from './codifierPart2';
import { CodifierNode } from '../types/ege';

export const CODIFIER_DATA: CodifierNode[] = [...CODIFIER_PART_1, ...CODIFIER_PART_2];

export const CODIFIER_BY_CODE: Record<string, CodifierNode> = Object.fromEntries(
  CODIFIER_DATA.map((node) => [node.code, node])
);

export const CODIFIER_SECTIONS = Array.from(
  CODIFIER_DATA.reduce((map, node) => {
    if (!map.has(node.sectionCode)) {
      map.set(node.sectionCode, {
        sectionCode: node.sectionCode,
        sectionTitle: node.sectionTitle,
        periodGroup: node.periodGroup,
      });
    }
    return map;
  }, new Map<string, { sectionCode: string; sectionTitle: string; periodGroup: CodifierNode['periodGroup'] }>())
    .values()
);
