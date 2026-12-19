# The Ogre's Cellar

A browser prototype of a turn-based fantasy dungeon crawler that looks like a real tabletop, with painted-style miniatures on a stone dungeon board. Rules are based on the D&D 5e SRD.

- Pick 4 heroes (solo) or 2 each (two players) from 10 premade level-5 heroes.
- Fight through five rooms in a row (stairs, guardroom, crypt, orc barracks, throne room) to Grukk the Ogre Chief.
- Open treasure chests for jewellery and gold, and claim the Holy Grail from the altar behind the throne to win.
- Explore freely, then roll initiative when enemies spot you.
- Movement, actions, bonus actions, attack rolls vs AC, saving throws, criticals, death saves and class features (Smite, Rage, Sneak Attack, Fireball and more).

Play it at https://itsjustrauk.github.io/tabletop-dungeon/

Online two player: choose **Play online**, copy the join link and send it to a friend. It uses PeerJS for a direct browser-to-browser connection (no game server). The host relays every move so both games stay in sync.

The game is in `index.html`; the dungeon layout, rooms, loot and props are in `level.js`. Everything (three.js r128 from cdnjs). Open it in a browser to run it locally.

Miniatures: [KayKit Adventurers and Skeletons](https://kaylousberg.com) by Kay Lousberg, CC0.
