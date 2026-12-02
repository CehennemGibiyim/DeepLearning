import base64
import unittest
from unittest.mock import patch

import transcribe


class TranscribeTests(unittest.TestCase):
    def test_unavailable_without_whisper_command(self):
        with patch.object(transcribe, "whisper_command", return_value=None):
            with self.assertRaisesRegex(LookupError, "kurulu değil"):
                transcribe.transcribe({"audio": "AAAA", "mime_type": "audio/wav"})
            info = transcribe.whisper_info()
            # whisper_info reads env/which itself; only assert shape
            self.assertIn("available", info)
            self.assertIn("model", info)

    def test_rejects_unsupported_type(self):
        with patch.object(transcribe, "whisper_command", return_value="/usr/bin/whisper"):
            with self.assertRaisesRegex(ValueError, "destekleniyor"):
                transcribe.transcribe({"audio": "AAAA", "mime_type": "video/mp4"})

    def test_rejects_bad_base64(self):
        with patch.object(transcribe, "whisper_command", return_value="/usr/bin/whisper"):
            with self.assertRaisesRegex(ValueError, "Base64"):
                transcribe.transcribe({"audio": "!!!", "mime_type": "audio/wav"})

    def test_runs_cli_and_reads_text(self):
        audio = base64.b64encode(b"RIFFfake-wav").decode()
        def fake_run(args, **kwargs):
            out_dir = args[args.index("--output_dir") + 1]
            import os
            with open(os.path.join(out_dir, "input.txt"), "w", encoding="utf-8") as fh:
                fh.write("merhaba dünya\n")
            class Done: returncode = 0; stderr = ""; stdout = ""
            return Done()
        with patch.object(transcribe, "whisper_command", return_value="/usr/bin/whisper"), patch.object(transcribe.subprocess, "run", side_effect=fake_run):
            result = transcribe.transcribe({"audio": audio, "mime_type": "audio/wav", "language": "tr"})
        self.assertEqual(result["text"], "merhaba dünya")
        self.assertEqual(result["language"], "tr")


if __name__ == "__main__":
    unittest.main()
