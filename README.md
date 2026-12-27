# Album Quest

Plan your record, keep every version, and hear it on tape.

- **Library**: every song and every version, uploaded as lossless FLAC (WAV, AIFF, MP3, M4A in).
- **Tracklist**: drag or arrow songs into order and play the record start to finish.
- **Plan**: pick a release day and nine deadlines count back from it; song stages tick milestones off.
- **Deck**: varispeed (tape-style speed and pitch), A/B loops, tape types, EQ, echo, reverb and a limiter. Save a song's sound or bounce it as a new version.
- **Share**: a private link to the record with downloads and timestamped comments.
- Several records per account. Keeps playing in the background on phones, with lock-screen controls.

Same account and data as the [Album Quest game](https://legitsmitty.github.io/albumquest/). Backend: Supabase (`aq_*` RPCs in the legitsmitty.github.io repo's `supabase/albumquest.sql`).

Single static page: `index.html` is built from `src.html` plus the shared tape engine (`_engine.js`) and audio pipeline (`_audio.js`) with `python3 build.py`.

Live at https://albumquest.github.io
