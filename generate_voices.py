"""
Generates warm neural offline MP3 voice-overs into www/audio/en/ and www/audio/bn/.
"""
import argparse
import asyncio
import json
import os
import edge_tts

VOICE_EN = "en-US-AnaNeural"
VOICE_BN = "bn-BD-NabanitaNeural"

async def synth_one(text: str, voice: str, out_path: str) -> None:
    if not text or (os.path.exists(out_path) and os.path.getsize(out_path) > 512):
        return
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    try:
        comm = edge_tts.Communicate(text, voice)
        await comm.save(out_path)
    except Exception as exc:
        print(f"Warning: skipped {out_path} ({exc})")

async def main(limit: int) -> None:
    if limit < 0:
        return
    json_path = "www/missions.json" if os.path.exists("www/missions.json") else "missions.json"
    with open(json_path, "r", encoding="utf-8") as f:
        data = json.load(f)
    missions = data["missions"] if limit == 0 else data["missions"][:limit]
    total = len(missions)
    for idx, m in enumerate(missions, 1):
        await synth_one(m["en"]["voice_instruction"], VOICE_EN, os.path.join("www", m["en"]["audio_file"]))
        await synth_one(m["en"]["voice_hint"], VOICE_EN, os.path.join("www", m["en"]["hint_audio_file"]))
        await synth_one(m["bn"]["voice_instruction"], VOICE_BN, os.path.join("www", m["bn"]["audio_file"]))
        await synth_one(m["bn"]["voice_hint"], VOICE_BN, os.path.join("www", m["bn"]["hint_audio_file"]))
        if idx % 10 == 0 or idx == total:
            print(f"[{idx}/{total}] Neural EN + BN voices ready")

if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("--limit", type=int, default=30, help="Number of missions (0 = all 500)")
    args = p.parse_args()
    asyncio.run(main(args.limit))
