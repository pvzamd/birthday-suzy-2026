// The words, one stanza per scene. app.js draws a picture for each line.
// Put *stars* around words to light them up in the scene's colour.
window.POEM = {
  name: 'Suzy',
  photos: {
    ring: 'assets/ring.jpg', // inside the Einstein ring
    you: 'assets/you.jpg', // the last scene, under "Happy Birthday"
    realities: ['assets/reality-1.jpg', 'assets/reality-2.jpg', 'assets/reality-3.jpg'], // "these vast new realities"
  },
  from: '— Parvez',
  scenes: [
    {
      key: 'convergence', label: 'convergence', accent: 'cyan',
      lines: [
        'when the stars align in a straight line',
        'when the strength of colourful rocks comes together',
        'when magic and science comes together',
        'when stories are born and kept alive',
        'becomes *Convergence*, *Infinity War*, *Doomsday*, *Tree of Multiverse*',
      ],
    },
    {
      key: 'noother', label: 'no other', accent: 'magenta',
      lines: [
        'still none can create no other *Suzy*',
        'creation reality makes it so *fuzzy*',
        'no *q-bit* can determine no *algorithm* is feasible',
        'a *nexus* quantum event made it possible',
        'un-understandable to any AI, AGI, or a Super intelligent',
        'not even a wish – god, genie, or *Mephisto* can grant',
      ],
    },
    {
      key: 'einstein', label: 'einstein ring', accent: 'gold',
      lines: [
        'every possible math, logic, science fail to get a clue',
        'algebra, calculus, multi dimensional geometry,',
        'loop theory, field theory, super symmetry,',
        'ML, NLP, neural network, reverse engineering,',
        'everything seems to create *Einstein Ring*',
      ],
    },
    {
      key: 'singularity', label: 'singularity', accent: 'cyan',
      lines: [
        "i'm grateful that you are born without inputting a *query*",
        "i don't need to know how it fits any kind of *theory*",
        'eons ago, on this day it happened with *spectacularity*',
        'and my future events started following that *singularity*',
      ],
    },
    {
      key: 'entangled', label: 'entangled', accent: 'magenta',
      lines: [
        'thanks for being depth in my *BST*, *entangled counterpart*,',
        "*n's complement*, *atomic number* in my periodic chart",
      ],
    },
    {
      key: 'root', label: 'root access', accent: 'green',
      lines: [
        'you are the *OS*, *Kernel*, embedded *BIOS/UEFI*',
        'along with *super user* terminal of my system',
        'i will always be *worthy* to possess',
        'the power of having you for the *eternal* timeframe',
      ],
    },
    {
      key: 'finale', label: 'until ∞', accent: 'gold',
      lines: [
        '*Happy Birthday Suzy*',
        'many many returns of the day',
        'until heat death of the universe',
        'until entropy collapse',
        'until all red dwarfs die out',
        'until protons decay',
        'until incursion until multiverse collapse',
        'you are the only one *nexus anchor being*',
        'through these vast new realities',
        'stay blessed, bless all living and non living beings',
        '*Happy Birthday Suzy*',
      ],
    },
  ],
};
