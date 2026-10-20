"""Build the silent desktop and mobile hero loops from the three still scenes."""

from pathlib import Path
import subprocess


ROOT = Path(__file__).resolve().parents[1]
IMAGES = [
    ROOT / "public/img/hero.webp",
    ROOT / "public/img/hero-ai-core.webp",
    ROOT / "public/img/hero-ai-website.webp",
]


def build(width: int, height: int, mobile: bool) -> None:
    output = ROOT / "public/img" / (
        "hero-cinematic-mobile.mp4" if mobile else "hero-cinematic-desktop.mp4"
    )
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y"]
    for image in IMAGES:
        command += ["-loop", "1", "-framerate", "1", "-t", "5", "-i", str(image)]

    filters = []
    for index in range(3):
        crop = "crop=810:1080:820:0," if mobile else "crop=1920:1080,"
        filters.append(
            f"[{index}:v]scale=1920:1080:force_original_aspect_ratio=increase,"
            f"{crop}zoompan=z='min(zoom+0.0006,1.07)':"
            f"x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':"
            f"d=24:s={width}x{height}:fps=24,trim=duration=5,"
            f"setpts=PTS-STARTPTS[v{index}]"
        )
    filters += [
        "[v0][v1]xfade=transition=fade:duration=1:offset=4[x1]",
        "[x1][v2]xfade=transition=fade:duration=1:offset=8,"
        "fade=t=in:st=0:d=0.5,fade=t=out:st=12.5:d=0.5,format=yuv420p[out]",
    ]
    command += [
        "-filter_complex", ";".join(filters),
        "-map", "[out]", "-c:v", "libx264", "-preset", "medium",
        "-crf", "26", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        "-an", str(output),
    ]
    subprocess.run(command, check=True)
    print(f"Built {output.name} ({output.stat().st_size:,} bytes)")


if __name__ == "__main__":
    build(1280, 720, mobile=False)
    build(720, 960, mobile=True)
