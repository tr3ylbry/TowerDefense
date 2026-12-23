# Astronauts vs Aliens

## Browser edition

Defend six lanes against waves of aliens in **Expedition 1.2**, the TypeScript and Phaser continuation of our CSC 335 project. Play a standalone map or earn stars across six campaign missions. The [tactical prototype](web/docs/EXPEDITION_1_2.md) adds optional challenges, mission-specific field tools and alien abilities, articulated defenders, upgrades for Astro Joe and Augie, and a combat report.

### Run locally

Use Node.js 22.12 or newer. GitHub Actions uses Node.js 24.

```sh
cd web
npm ci
npm run dev
```

Open the local URL printed by Vite. See the [browser guide](web/README.md) for controls, verification and build instructions.

For quick feedback from `web/`, run `npm test`. See [Testing and CI](web/docs/TESTING_AND_CI.md) for browser setup, regression checks and complete release verification.

### Project status

This is the [canonical game repository](web/docs/REPOSITORY_CONSOLIDATION.md). Develop, test and package the game here. Treydmark Labs presents approved builds and case studies.

- [`modernization`](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/modernization) is the browser development branch. [Verification notes](web/docs/EXPEDITION_1_2_REPAIR.md) cover the prototype and its regression tests.
- The [RC.2 baseline](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/d890e976c6c3d74e057c2e8a377aad8ef4f7f586) remains available separately. Public distribution requires [owner approval and external validation](web/docs/RELEASE_FINALIZATION.md#owner-checklist).
- Trey Bryant maintains this independent continuation. The [school-project-2019 tag](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/school-project-2019) and [master branch](https://github.com/tr3ylbry/astronauts-vs-aliens/tree/master) preserve the original project. [Asset credits](web/ASSET_CREDITS.md) document both editions.

## Original Java edition

This is a tower defense game with a gameplay similar to Plants vs Zombies. The main objective is to survive the attack of the aliens by generating income and placing astronauts to destroy the aliens.

## Getting Started

These instructions will get you a copy of the project up and running on your local machine.

### Prerequisites

* Eclipse
* JavaFX
* Java8

### Installing

Once Eclipse is intalled, select under the project's properties, to compile using Compiler's Compliance Level 1.8.

```
Properties -> Java Compiler -> Enable Project Specific Settings -> Compiler Compliance Level -> 1.8
```

Once selected, run AstronautsVsAliens.java as a Java Application.

### Examples

![Alt text](https://media.giphy.com/media/iE3bj8XqAUzn7tGOLy/giphy.gif?raw=true "Main Menu") ![Alt text](https://media.giphy.com/media/kyv1JEUKs4Pldn3BKc/giphy.gif?raw=true "Gameplay")

## Running the tests

Tests are performed using JUnit testing. 

## Built With

* [Java8](https://docs.oracle.com/javase/8/docs/) - The programming language used
* [Eclipse](https://www.eclipse.org/eclipseide/) - IDE used
* [JavaFX](https://docs.oracle.com/javase/8/javafx/get-started-tutorial/jfx-overview.htm) - GUI library used

## Authors

* **Mauricio Herrera** - [Github](https://github.com/mauherrerag)
* **Adrian Bao** - [Github](https://github.com/BaoAdrian)
* **Trey Bryant** - [Github](https://github.com/tr3ylbry)
* **Tim Lukau** - [Github](https://github.com/mothydula)
