# Hanging Weight: series timeline

The series splits at the end of **Live Weight** (part 2), at the scale. Each ending starts its own timeline.

```
                      LIVE WEIGHT (part 2)
                   the foreman's last week
                             |
                  the choice at the scale
                 /                        \
   "Too lean. Send him home."      "The line is short tonight."
   TIMELINE A: THE LOOP            TIMELINE B: THE PLANT CLOSES
            |                                |
   HANGING WEIGHT (part 1)         DEAD WEIGHT (part 3B, planned)
   Hans, night after night         years later, somebody explores
            |                      the old plant
   GRETA'S WALK (DLC)                        |
   she carries him out             GROSS WEIGHT (part 4B, planned)
            |                      the site is redeveloped
   NET WEIGHT (part 3A, planned)
   the weight follows them home
```

## What is fixed in both timelines
- Dunmore Provisions, the render line, and the number 61.2 kg.
- Halloran weighs what comes down the rail. The line is always exactly as short.

## Timeline A: the loop (he was sent home)
Released: Hanging Weight, Greta's Walk.

- **Net Weight (3A).** Hans is out, living with Greta. He still weighs 61.2 kg whatever he eats, he wakes at 22:00, and the radio with no battery still talks. Play as Greta in an ordinary flat that slowly rearranges itself into the plant: the hallway gets longer, the fridge is Cooler 2. Mechanic idea: keeping Hans awake and fed against a scale that will not move.
- Open question: does the loop end, or does Greta take his place on the card?

## Timeline B: the plant closes (the line was fed)
Nothing released yet. Halloran fed the cleaner to the line, the plant shut on schedule, and nobody came back for years.

- **Dead Weight (3B).** Twelve years on. You are a salvage surveyor (or an urban explorer with a camera) sent to price the scrap. No power, no Grader, no lockers to hide in: the building is the threat. The line starts on its own, the scale reads 61.2 with nothing on it, and the tags on the rail have your surname. Mechanic ideas: a camera with a night-vision battery instead of a flashlight, mapping the plant room by room for the survey, the rail moving things when you are not looking, finding Halloran's time cards for every night since.
- **Gross Weight (4B).** The site is converted to flats. A tenant on the floor where the kill floor was. The line is under the building.

## Carrying the choice across games
- Simplest: each game states which timeline it belongs to on its title screen.
- Better: Live Weight saves the ending in the browser (`localStorage`), and later games on the same site read it to pick a default timeline and change a few lines. This only works between games hosted on the same origin (the GitHub Pages builds share one; itch.io gives each game its own).

## Naming
Every title is a weighing term: live weight (the animal alive), hanging weight (the carcass on the hook), net weight (what is left to sell), dead weight, gross weight, tare (the container, a possible name for a final part).
