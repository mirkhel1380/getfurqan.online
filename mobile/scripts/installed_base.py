"""Verify the Android base assets inside the actual APK, not just build output."""
import hashlib
import json
from pathlib import Path


def verify_installed_base(read, names):
    mobile = Path(__file__).resolve().parents[1]
    raw = (mobile / 'dist/app-installed-content.json').read_bytes()
    assert read('app-installed-content.json') == raw
    report = json.loads(raw)
    assert report['platform'] == 'android'
    assert report['hadithEditions'] == 64 and report['ownedArticles'] is True
    assert report['quotationFont'] is True and report['quranReadingOffline'] is False
    assert report['bundledRecitationFiles'] == 0
    assert report['recitationDelivery'] == 'user-selected-surah-downloads'
    assert report['downloadQuotaBytes'] == 200 * 1024 * 1024
    assert not any(name.lower().endswith(('.mp3', '.m4a', '.ogg', '.wav', '.aac', '.flac')) for name in names)
    lock_bytes = (mobile / 'installed-font-lock.json').read_bytes()
    assert read('installed-fonts/manifest.json') == lock_bytes
    lock = json.loads(lock_bytes)
    font = read('installed-fonts/' + lock['file'])
    assert len(font) == lock['bytes'] and hashlib.sha256(font).hexdigest() == lock['sha256']
    assert read('installed-fonts/' + lock['notice']) == (mobile / 'notices/kfgqpc-hafs18.txt').read_bytes()
    # Article HTML, scripts, styles and all locale text must also be installed.
    expected = [mobile / 'dist' / name for name in ('topics.html', 'topics.css', 'topics.js')]
    for directory in ('topics', 'locales'):
        expected.extend(file for file in (mobile / 'dist' / directory).rglob('*') if file.is_file())
    for file in expected:
        relative = file.relative_to(mobile / 'dist').as_posix()
        assert read(relative) == file.read_bytes(), relative
    return report
