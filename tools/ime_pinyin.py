"""Optional refresh of the spelling table. Existing spellings survive unless --reset is set."""
import json
import sys
from pathlib import Path
from pypinyin import lazy_pinyin, load_phrases_dict

ROOT = Path(__file__).resolve().parents[1]
TABLE = ROOT / 'source/references/ime-pinyin.tsv'
DIGITS = str.maketrans('0123456789', '零一二三四五六七八九')
for phrase, spelling in {
    '昆都仑': 'kun du lun', '克什克腾': 'ke shi ke teng', '商都': 'shang du',
    '霍林郭勒': 'huo lin guo le', '康巴什': 'kang ba shi', '扎赉': 'zha lai', '扎鲁': 'zha lu', '扎兰': 'zha lan',
    '嘎查': 'ga cha', '内蒙古': 'nei meng gu', '和林格尔': 'he lin ge er',
    '鄂托克': 'e tuo ke', '磴口': 'deng kou', '土默特': 'tu mo te',
    '阿拉善': 'a la shan', '巴彦淖尔': 'ba yan nao er', '兴安': 'xing an',
    '回民': 'hui min', '锡林郭勒': 'xi lin guo le', '呼和浩特': 'hu he hao te',
    '九原': 'jiu yuan', '海勃湾': 'hai bo wan', '科尔沁': 'ke er qin',
}.items():
    load_phrases_dict({phrase: [[s] for s in spelling.split()]}, style='default')


def main():
    names = {r['name'] for r in json.loads((ROOT/'data/names.json').read_text())}
    names.update(r['placeName'] for r in json.loads((ROOT/'data/villages.json').read_text()) if r['placeName'])
    keep = {}
    if TABLE.exists() and '--reset' not in sys.argv:
        keep = dict(line.split('\t') for line in TABLE.read_text().splitlines())
    with TABLE.open('w', encoding='utf-8') as out:
        for name in sorted(names):
            keys = keep.get(name) or ' '.join(lazy_pinyin(name.translate(DIGITS)))
            out.write(f'{name}\t{keys}\n')


if __name__ == '__main__':
    main()
