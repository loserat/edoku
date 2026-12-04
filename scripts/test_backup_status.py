import importlib.util
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('backup_status', Path(__file__).with_name('create-backup-status.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class BackupStatusTests(unittest.TestCase):
    def test_receipt_requires_consistent_restoration_and_contains_no_paths(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            backup = root / 'backup'
            backup.mkdir()
            (backup / 'manifest.json').write_text('{}')
            database = {'tables': {'synthetic': {'rows': 1}}}
            manifest = {'createdAt': '2026-01-01T10:00:00+00:00', 'files': {'file': {'type': 'file', 'size': 42}, 'directory': {'type': 'directory'}}, 'database': database, 'artifacts': {'image.tar': 'proof'}}
            records = {
                'post-verified': {'postBackup': str(backup), 'verified': True, 'health': 'healthy', 'version': '0.8.0', 'image': 'synthetic-image'},
                'post-backup-restore': {'backup': str(backup), 'verified': True, 'candidateStarted': True, 'allRowsAndFilesPreserved': True},
                'restore-post': {'status': 'ready', 'version': '0.8.0', 'image': 'synthetic-image'},
                'restore-report-post': {'verified': True, 'sourceBackup': str(backup), 'database': database}
            }
            for name, value in records.items():
                (root / (name + '.json')).write_text(json.dumps(value))
            with patch.object(module, 'validate_manifest', return_value=manifest):
                record = module.build_receipt(root)
                self.assertEqual(record['fileCount'], 1)
                self.assertEqual(record['bytes'], 42)
                self.assertNotIn(temporary, json.dumps(record))
                self.assertNotIn('synthetic-image', json.dumps(record))
                records['post-backup-restore']['candidateStarted'] = False
                (root / 'post-backup-restore.json').write_text(json.dumps(records['post-backup-restore']))
                with self.assertRaises(ValueError):
                    module.build_receipt(root)


if __name__ == '__main__':
    unittest.main()
