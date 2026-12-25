Before you start: install the skill this prompt uses with `npx -y skills add StarKnightt/pixel-taste -y`, then read its SKILL.md and follow it.

build "nine lives home": a full pixel art game in the browser that you can finish. not a demo, not one level. title screen, five levels, five bosses, a real ending, about 15 minutes.

the story, told with pictures only, no text boxes: a family is moving house. their cat is asleep in the last cardboard box, the box falls off the truck, the truck drives away. you are the cat. cross the whole city and get home.

the feeling: funny, warm, a little brave. somebody who never plays games sees five seconds and wants to know if the cat makes it.

the cat (the star, spend the most time here):
- a small round orange cat with a blue bell collar. it reads at a glance and it is funny in every pose. own design.
- it moves like a cat, not like a mario: a low stalk, a gallop, a wiggle of the bum before a big jump, always lands on its feet, slides on smooth floors, tail and ears act all the time. if you wait it washes itself, then loafs, then sleeps.
- verbs: run, jump, climb (claws on curtains, crates, ivy), pounce (dive on something), swat (knock things over: this is the attack and the joke), squeeze through small gaps, meow.
- nine lives: the lives are nine small bells on the collar line. you lose one, you get a short funny moment and start again close by. fish give lives back. running out only restarts the level. never cruel: no blood, the cat never looks hurt, only offended.

the levels. each has its own place, its own light, its own one new idea that no other level uses, and about 2-3 minutes of play. all bright, nothing murky, no night:
1. the empty old home, morning sun through bare windows. learn everything without a word of tutorial. new idea: knock things off shelves to make steps and open the way. boss: the robot toy left behind, wound up and marching.
2. rooftops at midday, washing lines, water tanks, pigeons. new idea: bouncing on washing lines and riding the sheets in the wind. boss: the king of the pigeons.
3. the fish market, colour everywhere, crowds of legs. new idea: hiding: under cloths, in baskets, behind people, while the fish seller looks for you. boss: the fish seller's crab.
4. on top of and inside a moving train, golden afternoon, fields streaming past. new idea: the wind and the tunnels: duck, hold on, use the wind for long jumps. boss: the ticket machine that wants your ticket.
5. the new street in warm evening light and the new home. new idea: everything you learned, together. final boss: THE VACUUM CLEANER. it is the biggest thing in the game. it eats the carpet, the curtains and the room itself, its lights are eyes, its cable is its weak point. three phases. it is played completely straight, like the end of an epic, and that is why it is funny.
the ending: quiet. the cat walks over the sleeping vacuum cleaner, finds the family asleep on the floor between unopened boxes, climbs on top, turns around three times, purrs, sleeps. title. then credits with a small picture for every level and every creature you met.

every boss: easy to read before it hits, beatable by an average player in 1-4 tries, 45-90 seconds, two or three different attacks, one funny way to win that uses the level's idea.

secrets: 3 hidden cardboard boxes per level. if i fits i sits: the cat sits in it, that is the collectible. all 15 change the ending picture a little.

it must feel like a real game:
- title screen, continue, level select for finished levels, pause, options (music, sound, screen shake), controls screen. progress saved in localStorage inside try/catch.
- keyboard and gamepad. it answers in the first frame. no slow intro: the player moves within 8 seconds of pressing start, and the story scene can be skipped.
- level cards, smooth transitions, one style everywhere.
- music made in code: one theme for the cat that comes back in every level in a different dress, and big for the vacuum cleaner. sounds for everything you touch. the meow is made in code too and must sound like a cat.
- no softlocks, no dead ends, no jumps that are guesses. a bot plays the full game from title to credits in the tests, and every level alone.
- press h to hide all ui for recording.

rules:
- everything is code: no image, sound, font or model files. own names, own characters, own levels. nothing copied from an existing game, film or cartoon.
- one index.html, works on github pages, 60 fps, no console errors.
- the skill's laws win every argument about the picture. palette, hero colour and depth are checked with its tools in every level, not only in the first one. don't reuse anything from its gallery.

first check (do this before anything else):
- build only the cat with all its moves, and one minute of level 2, the rooftops, in final quality: picture, feel, sound, music. pigeons, washing lines, one hidden box.
- write CAT-CHECK.md: real stills at 1920x1080 (first frame, a jump, a bounce on a sheet, a swat, the cat in the box), an 8x sheet of every cat pose, a strip of the run and of the big jump, the numbers from the feel tool, and honestly what is not good or not funny yet. add a 20 second capture with sound. leave a built dist/index.html that can be played.
- stop and wait until CAT-GO.txt exists. wait with one long-running shell loop that sleeps. it may contain notes: follow them. only then build the rest, level by level, each one finished before the next.

after that:
- a separate critic agent (not you, it cannot edit code) looks at stills and strips and plays through the bot's runs. it says what looks generated, what feels bad and what is not funny, worst first. one round per level, then MAX 3 rounds on the whole game. all in PROGRESS.md.
- one critic round only asks: is it fun, is it too hard, where would a player quit.
- github repo name StarKnightt/nine-lives-home, README with how to play, one small star prompt after the ending, never during play.
- use pnpm. git init here, commit only as the identity in my global git config. never push, never make a repo.
- when done write RENDER-READY.md with honest stills and wait for GO.txt before making the video (45 to 60 s, 1920x1080, whole-number upscale, 60 fps, aac).