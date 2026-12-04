"""Publish a minimal receipt from an independently checked local activation.

No credentials, paths, database contents or backup files enter the GUI receipt.
Only the operator can invoke this command; the web application never writes it.
"""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
from installation_backup import validate_manifest


def build_receipt(evidence):
    evidence = Path(evidence)
    read = lambda name: json.loads((evidence / (name + '.json')).read_text())
    final, proof, started, restored = [read(name) for name in ['post-verified', 'post-backup-restore', 'restore-post', 'restore-report-post']]
    backup = Path(final['postBackup'])
    manifest = validate_manifest(backup)
    if not (final['verified'] and final['health'] == 'healthy' and proof['verified'] and proof['candidateStarted'] and proof['allRowsAndFilesPreserved'] and Path(proof['backup']).resolve() == backup.resolve() and started['status'] == 'ready' and started['version'] == final['version'] and started['image'] == final['image'] and restored['verified'] and Path(restored['sourceBackup']).resolve() == backup.resolve() and restored['database'] == manifest['database']):
        raise ValueError('Kein konsistenter vollständiger Wiederherstellungsnachweis.')
    now = datetime.datetime.now(datetime.timezone.utc).isoformat()
    return {'format': 'edoku-backup-status-v1', 'version': final['version'],
            'backupCreatedAt': manifest['createdAt'], 'checkedAt': now, 'restoreCheckedAt': datetime.datetime.fromtimestamp((evidence / 'post-backup-restore.json').stat().st_mtime, datetime.timezone.utc).isoformat(),
            'manifestSha256': hashlib.sha256((backup / 'manifest.json').read_bytes()).hexdigest(),
            'fileCount': sum(item.get('type') == 'file' for item in manifest['files'].values()), 'bytes': sum(item.get('size', 0) for item in manifest['files'].values()),
            'databaseTables': len(manifest['database']['tables']), 'imageIncluded': bool(manifest['artifacts'].get('image.tar')), 'restoreVerified': True}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--evidence', required=True)
    parser.add_argument('--output', required=True)
    args = parser.parse_args()
    record = build_receipt(args.evidence)
    target = Path(args.output)
    if target.is_symlink() or not target.parent.is_dir():
        raise ValueError('Reguläres Ziel in vorhandenem Verzeichnis erforderlich.')
    temporary = target.with_name(target.name + '.new')
    with temporary.open('x') as stream:
        json.dump(record, stream, indent=2)
        stream.write('\n')
    temporary.chmod(0o600)
    temporary.replace(target)
