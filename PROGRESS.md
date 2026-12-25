# Progress

## First check: the cat and one minute of rooftops

- Built: the cat (29 poses, tail on a spring chain), its moves, the rooftops slice, sound, music, title, one end beat.
- Critic round 1 (separate agent, read only), worst first, and what was done:
  1. Cat falls through washing lines (75 of 200 drops) -> landing uses the line's hanging height; 0 of 600 now.
  2. Bells go below zero -> last bell plays its own beat, then the level restarts with nine.
  3. Fat pigeon takes bells without warning -> only the charge costs a bell, after 0.75 s of swelling; touching it is a free shove.
  4. Truck is behind the cat -> it now stays about 85 px ahead.
  5. Cat washes while the truck leaves -> ears up, watches, one meow, looks at you, then one lick.
  6. Moves never discovered -> Up on the key row, key pictures where they help, a ledge that needs the big jump, a pigeon that practises it.
  7. Pot on pigeon almost never lands -> the pigeon comes to look; wider catch.
  8. Mouth reads as two red dots -> a small smile.
  9. Weasel body, stick tail -> shorter stalk and pounce, tail wave in the run.
  10. Sheet grip unclear, hangs for ever -> paws wide, claw marks, lets go by itself.
  11. Idle stripes flicker -> stripes measured in pixels along the spine.
  12. Background generated -> quarters, streets and trees on the hill, quieter tiles, two cloud layers with parallax.
  13. Front plants hide a landing, last wall empty -> plants kept away from the lines, balconies, washing, a neighbour's cat.
  14. Pots overlap, feel tool stopped, invisible blinking -> pots push each other, feel tool passes, the cat flashes pale.
- CAT-GO.txt received (it asked for the walk, the far town, light on the terrace, a joke for the pigeon's bell, the big jump). MORE.md received (music, menu, full levels, trailer plan).


## Music and menus
- Three themes written and compared by numbers (music-check/); the best one is in every level. Nothing here was judged by ear.
- Title, continue, new game, level map, options, credits, pause; keyboard, mouse, pad; saving guarded. tools/menus.mjs presses the real keys.

## Level 1: nobody home
- Critic (separate agent, read only; it saw stills and played through scripts, it did not see motion). Major, and what was done:
  1. The marcher did not march when the cat stood on the floor -> a comment had swallowed that line of code. Fixed; the whole source was searched for the same slip.
  2. Swatting him from the front cost a bell and said nothing -> it clangs, pushes the cat off, and the bucket overhead swings. Only his dash and his fist cost bells.
  3. Hard rectangles in the sunbeams -> small leaf shapes, only on wallpaper and tiles.
  4. The bath looked like a placeholder -> a real tub, a real toilet, round bubbles.
  5. The plank looked like part of the house -> yellow, leaning, wobbles when the cat passes.
  6. The kitchen door did not point at the iron -> every knock on the door shakes the iron on its shelf.
  7. Out of bells at the boss sends you back to the start of the level -> kept: PROMPT.md asks for exactly that.
  Minor, done: the pan step can no longer be skipped by a plain jump; stairs end at the floor; own pose for the fright; a box falls off the truck at the end; ears go down.
  Minor, left: trunks in the attic are plain; dust drifts over the earth; the raft hides the duck.
- Own finding: the measuring tool lost the height of every place it was sent to, so level 1 had only been measured in its cellar. Fixed and measured again: passes. Title 41.5 % open sky (limit 40), the kitchen is very still, bath and roof slightly flat.

## Level 2: washing day
- The first check's minute plus: the square, the drying tower, the king's terrace, the long roof; 3 boxes, 2 scratching posts, a low way round, THE KING OF THE PIGEONS.
- From CAT-GO: the walk is redrawn; the far town has a gasholder, an opera, spires, a crane, a windmill and a cable car; shadows on the terrace; the pigeon wears the bell it won, and gives it back when pounced on; a cat under a ledge that is too high crouches by itself, so jump alone does the big jump (14 strangers who press keys at random got up in 1 to 16 s).
- Critic (separate agent, read only; stills, strips and its own scripted fighters, no sound, no motion). Major, and what was done:
  1. The king's charge hit cats that jumped it -> lower box, and a cat above his shoulders bounces off him. A script that jumps late now wins.
  2. A cat that did nothing took half his hearts -> a cat that has just been thrown is not an attack. Doing nothing now loses nine bells and takes no hearts. In his last third he turns round and charges twice.
  3. The walk -> drawn again: longer stride, far legs darker, shoulders and hips roll, the head nods.
  4. The far hill was one heap of boxes -> a wood, a bare slope with vines, two streets, six big buildings.
  5. The bell joke was hard to read -> a bell twice as big, rung at the camera, for a second longer.
  Minor, done: a line to bounce over the flat middle; the third fat pigeon sits on a line; the king hovers lower; he waits for his birds; shadows on the mint walls; a pigeon tangled in a shirt before the arena.
  Minor, left: the ending stare is still a small cat in a wide frame.
- tools/bots/king.js, one run each: does nothing = loses; late jumper = wins in 72 s, 5 bells lost; slow = 55 s, 4 lost; fair = 44 s, 2 lost.

## Level 3: fish day
- Built: the market hall; three stalls with a seller who looks up, cloths, five customers with long skirts, a basket on a stick, an octopus that throws you, small crabs, a net, girders over everybody's head (secret), 3 boxes, 2 posts, THE CATCH OF THE DAY.
- Critic (separate agent, read only; stills and its own scripts, no sound, no motion). Major, and what was done:
  1. Nobody had to hide: holding right was never seen -> the seller hears running paws, looks up, starts the sweep in front of the cat and sees moving cats faster. The same kind of script is now caught 11 times and runs out of bells.
  2. The crab poked under a cloth that had always been safe -> its first look under the cloth is long and harmless, with the X key shown; later ones come after a warning.
  3. Leaving the cloth each time was a stalemate -> after two empty looks it charges the cloth and gets it over its head.
  4. Too short -> in the last third it throws one table away, looks under both sides, and snaps twice. Fair script 40 to 45 s.
  5. The eyes were covered by the claw and the cloth -> whole eyes, in front of the cloth.
  6. The hidden ears looked like spectacles -> a white lump with two points.
  7. The crate wall and its net -> the net leans on the crates, pushing right climbs it, a small crab shows how.
  8. The customers noticed nothing -> they stop, look down at the skirt, think about it, and one drops a fish.
  Minor, done: price tag falls with every hit; people you could describe in the crowd; the basket's slot closes when it hides you.
  Minor, left: the seller still has both arms in the stall while the big arm is out.

## Level 4: the ten to six
- Built: a train that streams past mountains, hills, fields and poles; gusts (claws down, or behind a vent), tunnels (be shorter: the ducks know first), an express whose wake carries a long jump; a sleeping compartment with a trolley, wool and luggage racks; suitcases and somebody's washing in the wind; a mail hook that brings the cat back; 3 boxes, 2 posts; TICKETS PLEASE.
- Own scripts: whole level 126 s with 3 boxes; the machine: fair player 60 s and 1 bell, slow player 88 s and 4 bells, doing nothing or only ducking never wins; five minutes of random keys find no dead end.
- Fixed on the way: the stamp could land while the tunnel warning told you to stay down; a tape that had already passed could still hit; a low tape could come during a gust.
- Critic (separate agent, read only, own probes). Seven majors, all measured, and what was done:
  1. The air was optional (never pressing Down cost one bell) -> the gust is now stronger than running, the ducks lie flat for it, and it shows the Down key.
  2. The long jump was not needed -> behind the second gap there is only the near ladder.
  3. Waiting for the express was punished -> its wake no longer pushes a cat that is standing.
  4. The machine could be mashed -> only tunnels cost it hearts. It sees the tunnel (and folds itself flat) when it is looking to the front, so the cat has to be on the other side; a paw on the stuck stamp makes it change places. Mashing now loses all nine bells, a fair script wins in 53 s without losing one, a slow one needs more than one try.
  5. From the roof the train hardly moved -> engine smoke, poles, wires and poplars go by above the roof, their shadows run along the coaches, and the country hops 1 px at every rail joint.
  6. The carriage was easy to miss -> a piano with a wardrobe on it is tied to the roof; the open door and a fish are below it.
  7. Not a golden afternoon -> new sky, sun clear of the peaks, rose mountains.
  Minor, done: the Up key and a fish at the hatch; the express is green, round-windowed and lower. Minor, left: coach roofs are all one height; window faces repeat.

## Level 5: LAMPLIGHT
- Own colours: cornflower to rose sky, plum shade, lemon windows, bottle-green hedges. Own trick: stand in front of a lamp and your shadow is a tiger. Own joke: the dog, three times, the third time he frightens himself.
- Everything learned comes back once: bounce, line, dry places, hold on, ride, swat, squeeze, climb.
- The vacuum cleaner: eats the carpet, then the curtains and the paper, then the wall. Its cable is pulled while it is stretched; the last heart can only go with the plug.
- Players against it (tools/bots/vacuum.js): nobody / only meows / masher never win; slow (65 % of dodges, late) runs out of lives; average wins in 76 s with 4 lives lost; fair wins in 46 s with 1.
- Critic round (used, by a separate agent that cannot edit): 7 major. Fixed: starting again in the middle of a boss left the cat locked in the boss room (all levels had this bug), the finale could be skipped, no meow hint in the stare, the plug was not marked, the tiger did not reach the dog, no hint on the third lamp, the dog's own shadow did not read as a dog. Also: stripes and an eye in the big shadow, bigger sprinkler warning and wet grass, three kinds of neighbour, things under the floor and in the lawn, longer leaf gusts.
- Left: a good jumper can cross the pond without waiting for the boat (kept as a shortcut); the scratching post by the second gate is sometimes behind the cat.

## The ending and the credits
- Ending: a new room, the family asleep between boxes, drawings of the cat on the wall, a bowl that is already full. The last steps can be walked by the player or it happens by itself. Up, three turns, asleep. Every found box puts one thing on the shelf; all fifteen bring lights and two visitors to the window. The dog looks in.
- Credits: the cat walks past a postcard of every level and everybody it met, drawn by the levels themselves. Anybody not met is a dark shape with a question mark. One small star prompt after it, never in play.

## The whole game, critic round 1 of 3
Seven MAJOR or near it, all fixed:
- starting again during the truck scene left no cat (state reset);
- a crab walked over the last post of level 3 (its walk is shorter now);
- the clock forgot time after CONTINUE, and bells that had run out counted as kept (the save keeps both; running out costs three on the card);
- NEW GAME over an old save kept the old memory of hints and creatures;
- the last joke of level 5 was behind the hose (it is drawn behind the cat once the machine sleeps);
- level 3 looked the same from end to end: it is four halls now, fish, ice, flowers, loading doors;
- the tiger did not read as a tiger: it is drawn now, not enlarged, on a wall without bricks.
Minor and fixed: map song, a panel behind the title menu, the ending asks twice before it is skipped, the map goes back to the last post.

## The whole game, critic round 2 of 3: is it fun, is it too hard, where would a player quit
Answer: fun in short bursts, not too hard, level 1 most likely to lose somebody. Fixed:
- level 1: the attic had a way out into the garden with no way back; three hints never showed because their range was too low; pan, iron, duck and ladder have a hint, and things that can be pushed tremble when the cat is near;
- level 3: a cloth under the third stall;
- level 4: a ladder out of the second gap;
- level 5: after a soaking the wind blew the cat straight back in. The boat is moored, the first two soakings are free, the wind stops; the second lamp creaks; the vacuum sweeps back in its last phase;
- level 4: the machine lies on its back longer, a slow player wins now (108 s, 3 lost);
- levels 1 and 2 ended on the same joke. Level 2 ends with a sock.
Left: most bosses are attack, get stuck, get swatted. The bosses differ in what gets them stuck.

New bots: `states` (leaving, coming back, starting again), `stuck` (places with no way out), `full`, and `tools/all.mjs`, which runs them all.

## The whole game, critic round 3 of 3 (the rounds are used up)
One certain MAJOR, one probable, no hard dead end. Fixed after the round, so no critic has seen these fixes, only the bots and me:
- MAJOR: the title menu hung half outside its panel. It fits now.
- MAJOR (probable): the shut kitchen door in level 1 stopped every beginner bot. A paw from the counter now knocks the pan down, and its hint is seen from the whole kitchen. Whether a person now sees it at once is not known.
- level 2 has a post before the big jump; level 5's pond costs no bells; level 4's machine jumps over to the right side after one failed tunnel, not two; the duck's hint is seen from the floor.
- the bosses' hearts sit at the bottom, off everybody's head; the sock looks like a sock; the closing words have a panel; the first post on the train stands clear of the old lady.
Left as it is: level 3 can be rushed by somebody who does not mind losing bells; the cat is small under the cloth in the crab fight; crossing the sleeping machine is hops, not a walk.
