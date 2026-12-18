"""Generate optional title suggestions on the runner, never send stories to an API."""
import json
import subprocess
import sys
from pathlib import Path

path = Path('flowers/catalog.json')
data = json.loads(path.read_text(encoding='utf-8'))
pending = [w for flower in data['flowers'] for w in flower.get('works') or []
           if w.get('translate') is True]
if not pending:
    sys.exit('请先勾选待翻译并保存。')
langs = {'en', 'it', 'fr', 'ja', 'es', 'de'}
if any(not (w.get('title') or '').strip() or w.get('language') not in langs for w in pending):
    sys.exit('请为所有待翻译作品填写作品名并选择支持的外文语言。')

pip = [sys.executable, '-m', 'pip', 'install']
subprocess.run(pip + ['torch', '--index-url', 'https://download.pytorch.org/whl/cpu'], check=True)
subprocess.run(pip + ['argostranslate==1.11.0'], check=True)
from argostranslate import package
package.update_package_index()
models = package.get_available_packages()
pairs = {('zh', 'en')} | {('en', w['language']) for w in pending if w['language'] != 'en'}
for source, target in sorted(pairs):
    model = next(m for m in models if m.from_code == source and m.to_code == target)
    package.install_from_path(model.download())
from argostranslate.translate import translate
for work in pending:
    english = translate(work['title'].strip(), 'zh', 'en')
    lang = work['language']
    result = english if lang == 'en' else translate(english, 'en', lang)
    if not result.strip():
        sys.exit('翻译失败，未修改馆藏。')
    work['translationDraft'] = result.strip()
    work['translate'] = False
path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
