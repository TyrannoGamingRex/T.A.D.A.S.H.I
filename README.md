# Tadashi

**Your own AI, living on your own drive. Plug it in, press Start, and talk.**

Put Tadashi on an external drive, USB stick or your PC, and set him up once. After that, his whole brain is on that drive.

- **Works offline:** no Wi-Fi needed to chat, talk or read your documents
- **No data centers:** your own PC does the thinking, so your questions aren't sent to a company's servers
- **No credits, no account, no monthly fee:** chat as much as you like
- **Take him with you:** plug the drive into another Windows PC that meets the requirements below and double-click **Start**, with nothing to install

You only need the internet for the first setup, and for things that are online anyway, such as asking him to search the web.

![Tadashi's main screen with a chat](docs/screenshot.png)

## What he can do

- **Chat and talk:** type, press Talk, or turn on Neural Link for hands-free conversation
- **Remember:** saved chats, separate projects and an incognito mode
- **Read documents:** PDF, Word and text files (about the first few pages)
- **Look at photos and videos:** optional; videos are read as four still frames, without sound
- **Run your PC:** optional commands such as "open Steam", "search for gaming mice" or "scroll down"
- **Phone remote:** use your phone as a touchpad, keyboard and media remote on home Wi-Fi
- **AirForge (experimental):** floating panels over your webcam that you move with your hands

## Pictures

These are the app's real screens, filled with sample text. In the AirForge picture, a plain background stands in for the webcam.

**Tadashiing:** what you see while he works on an answer

![The core changing shape while Tadashi works on an answer](docs/tadashiing.png)

**AirForge:** panels that float over your webcam

![AirForge with clock, timer, notes, to-do, calendar and 3D viewer panels](docs/airforge.png)

**Starting up**

![Tadashi's start-up screen](docs/boot.png)

**Phone remote**

<img src="docs/remote.png" alt="Phone remote with a touchpad, keyboard keys and power buttons" width="260">

## What you need

- 64-bit Windows 10 or 11
- 16 GB of memory recommended
- About 4 GB of free space, or about 13 GB with every option
- Internet for the first setup
- A microphone for voice and a webcam for AirForge

He runs on the processor, so replies can take several seconds. So far he has only been used on one laptop (Ryzen 7 5825U, 16 GB).

## Install

1. Click **Code**, then **Download ZIP**, and unzip it onto the drive where you want Tadashi to live. An external SSD is best. A hard drive or USB 3 stick works too, but he takes longer to start.
2. Double-click **Setup** and answer the questions. It downloads the AI models and tools from their official pages.
3. Double-click **Start**. From now on, this is all you do: plug in the drive and press Start. Keep the black window open, because that is his brain.
4. To save chats, click **Memory**, then **Load memory**, and pick the `user` folder inside your Tadashi folder.

Windows may warn you about files from the internet. The code is all here, so you can read it before running it.

| File | What it does |
|---|---|
| Start | The everyday version |
| Start Smart | Better answers, but slower |
| Start Vision | Can see photos and videos |
| Commands on or off | Lets Tadashi control this PC, or stops him |
| Phone remote | Turns on the phone remote until you close its window |
| Auto-start on or off | Starts Tadashi when this drive is plugged in, on this PC only |

Close one version before starting another. To change what he knows about you, edit `user\about.js` in Notepad.

## Please read: safety

- **Commands and the phone remote can control your PC.** Commands are off unless you turn them on, and the remote only runs while its window is open.
- Neural Link hears everyone in the room. With commands on, a video or another person could trigger one.
- Use the phone remote only on a home network you trust. It is protected by a code, but the connection is not encrypted, so don't type passwords through it.
- Commands like "search" and "open YouTube" use the internet.
- Your chats and documents are saved as plain text in the `user` folder. Anyone with your drive can read them.
- He can be confidently wrong. Check anything important.

## If something goes wrong

- **The black window closes or shows a memory error:** close other apps or restart your PC, then try again.
- **"Some files are missing":** run Setup again. It continues where it stopped.
- **The phone can't connect:** use the same Wi-Fi, and set it to a private network in Windows.

## Remove

Turn off auto-start if you used it, then delete the folder.

## Credits

**Created by Abdullah Barlas.** The code was written with Claude, by Anthropic.

**Models**

- Qwen3, Qwen2.5 and Qwen3-VL by the Qwen team, Alibaba (Apache 2.0)
- GGUF versions of the Qwen models by bartowski
- Whisper speech recognition by OpenAI (MIT)
- Kokoro voice by hexgrad (Apache 2.0)
- Converted Whisper and Kokoro files from the KoboldCpp team

**AI engine**

- KoboldCpp by LostRuins and contributors (AGPL-3.0)
- llama.cpp, whisper.cpp and ggml by ggml-org and contributors (MIT)
- TTS.cpp by mmwillet and contributors (MIT)

**App and tools**

- Electron by the OpenJS Foundation and contributors (MIT)
- MediaPipe Hands by Google (Apache 2.0)
- PDF.js by Mozilla (Apache 2.0)
- Mammoth by Michael Williamson (BSD 2-Clause)

**Inspiration**

- J.A.R.V.I.S. from Marvel’s films

Setup downloads these projects from their own pages, and they keep their own licenses. Tadashi is not affiliated with or endorsed by any of them.

## License

Tadashi's own code is under the [MIT License](LICENSE).
