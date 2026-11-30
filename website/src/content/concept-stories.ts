// Proposed creative directions, authorised for catalogue copy; these are not built interactions.
export interface ConceptStory { title: string; sellingPoint: string; journey: string[] }
export const CONCEPT_STORIES: Record<string, ConceptStory> = {
  "divali": {
    "title": "Festival of Lights",
    "sellingPoint": "Let your greeting arrive with the last light in the rangoli.",
    "journey": [
      "Enter a courtyard at dusk, where an unlit pattern waits on the paving.",
      "A guided lamp-lighting sequence follows the rangoli, with each diya adding warmth to the courtyard.",
      "The final light reveals your invitation or Divali wish beside the completed pattern."
    ]
  },
  "chinese-spring-festival": {
    "title": "Red Envelope",
    "sellingPoint": "A small red envelope carries a whole New Year welcome.",
    "journey": [
      "Pass beneath swaying lanterns toward a warmly lit doorway.",
      "A red envelope on the console is brought into view and its gold fastening opens.",
      "Your New Year invitation or greeting unfolds inside, with the lantern-lit home behind it."
    ]
  },
  "eid-ul-fitr": {
    "title": "Moonlit Welcome",
    "sellingPoint": "Welcome loved ones to a table with a place waiting for them.",
    "journey": [
      "Approach a lantern-lit arch beneath a crescent moon.",
      "The view passes into the courtyard and settles at the table prepared for family and friends.",
      "A place card opens into your Eid invitation or personal greeting."
    ]
  },
  "weddings": {
    "title": "Garden Vows",
    "sellingPoint": "Let guests discover your wedding details at the end of a garden path.",
    "journey": [
      "Follow a flower-lined path toward a quiet pavilion.",
      "The view circles the small table as a sealed invitation is gently unfastened.",
      "Your wedding wording opens for reading, with the garden framing the moment."
    ]
  },
  "birthdays": {
    "title": "Birthday Surprise",
    "sellingPoint": "Save the birthday message for the moment the candle goes out.",
    "journey": [
      "Step into a room with a cake, gifts and a small cluster of balloons.",
      "A guided candle-blowing moment dims the flame and lets the room lights soften.",
      "Your birthday invitation or wish appears in the candle's place on a readable card."
    ]
  },
  "new-year": {
    "title": "Midnight by the Sea",
    "sellingPoint": "Start the year quietly, then end on a bright reveal.",
    "journey": [
      "Arrive on a seaside terrace just before the celebration begins.",
      "Two glasses rise for a toast as a few fireworks open over the lagoon.",
      "The view settles beside the lantern and your New Year message opens."
    ]
  },
  "easter": {
    "title": "Sunday Sunshine",
    "sellingPoint": "A warm Easter greeting tucked into a sunny breakfast scene.",
    "journey": [
      "Morning light falls across bread, flowers and a basket of decorated eggs.",
      "The basket cloth folds back to reveal a small illustrated egg among the others.",
      "Its decoration becomes the frame for your Easter invitation or wish."
    ]
  },
  "holi": {
    "title": "Colours in the Courtyard",
    "sellingPoint": "Turn three bowls of colour into one joyful invitation.",
    "journey": [
      "Step into a flower-filled courtyard and cross to the bowls on the stone bench.",
      "A short swirl draws a ribbon of colour from each bowl across the paving.",
      "The colours settle around your Holi message without covering the words."
    ]
  },
  "ganesh-chaturthi": {
    "title": "Marigolds and Modak",
    "sellingPoint": "A calm, respectful setting for sharing your Ganesh Chaturthi gathering.",
    "journey": [
      "Approach a marigold-garlanded Ganesh figure with modak and a softly lit diya before it.",
      "The view pauses beside the modak and the lamp while the marigolds and warm light come into focus.",
      "Your gathering details or greeting open on a separate card, set apart from the figure."
    ]
  },
  "maha-shivaratri": {
    "title": "By the Sacred Lake",
    "sellingPoint": "A peaceful lakeside walk that leads gently into your message.",
    "journey": [
      "Follow a quiet stone path beside the lake at dusk.",
      "The view moves past the offering tray and rests near the small illuminated shrine.",
      "A separate reading card presents your Maha Shivaratri message without altering the sacred objects."
    ]
  },
  "thaipoosam-cavadee": {
    "title": "Flowers of Devotion",
    "sellingPoint": "Share the occasion through a respectful courtyard scene.",
    "journey": [
      "Enter a temple courtyard prepared with flowers and ceremonial milk pots.",
      "The view follows the flowerwork of the cavadee before drawing back to the entrance.",
      "Your ceremony or gathering information appears on a separate invitation card."
    ]
  },
  "ugadi": {
    "title": "A Fresh Beginning",
    "sellingPoint": "Open the door to a new season and a personal welcome.",
    "journey": [
      "Begin at a wooden threshold beneath fresh mango leaves.",
      "The doors open onto a bright garden as sunlight reaches the festive tray.",
      "A folded card beside the tray rises to reveal your Ugadi invitation or greeting."
    ]
  },
  "raksha-bandhan": {
    "title": "Ties That Stay",
    "sellingPoint": "Make a small thread carry a message of lasting connection.",
    "journey": [
      "Move closer to two separate rakhis laid beside sweets and a diya.",
      "One rakhi lifts gently by its loose threads, showing its woven details before resting again.",
      "Your Raksha Bandhan wish opens beside the pair, with both threads still visible."
    ]
  },
  "mauritius-independence": {
    "title": "Our Island, Together",
    "sellingPoint": "Bring the warmth of an island celebration into a shared invitation.",
    "journey": [
      "Arrive at a family veranda overlooking the lagoon, with the flag in the garden.",
      "The view joins the table as glasses rise in a short celebratory toast.",
      "The view turns toward the open view and your celebration details appear."
    ]
  },
  "valentines-day": {
    "title": "A Table for Two",
    "sellingPoint": "An intimate invitation with a place already set for someone special.",
    "journey": [
      "Approach a candlelit balcony table at sunset.",
      "The rose is moved aside and the red envelope slides into the centre of the setting.",
      "Your invitation or personal note opens between the two place settings."
    ]
  },
  "womens-day": {
    "title": "In Her Honour",
    "sellingPoint": "Put a personal message of appreciation at the centre of the day.",
    "journey": [
      "Morning light reaches a bouquet, a leather notebook and a sealed letter by an open window.",
      "The letter's seal lifts while the bouquet casts a slow, moving shadow across the notebook.",
      "Your appreciation message unfolds from the letter, ready to read at its own pace."
    ]
  },
  "mothers-day": {
    "title": "A Morning for Mum",
    "sellingPoint": "Deliver a little care before the words are even read.",
    "journey": [
      "A breakfast tray is carried onto a sunny garden veranda.",
      "The cup and flowers settle, then the card is lifted from beside the plate.",
      "Your Mother's Day message opens over the tray, with the garden still in view."
    ]
  },
  "fathers-day": {
    "title": "His Favourite Corner",
    "sellingPoint": "Hide a personal surprise in his favourite quiet corner.",
    "journey": [
      "Approach an armchair with a book, tea and a small wrapped gift nearby.",
      "The book opens and a tucked-in bookmark slips into view.",
      "The bookmark expands into your Father's Day greeting or invitation."
    ]
  },
  "mens-day": {
    "title": "Sunset by the Shore",
    "sellingPoint": "A thoughtful pause to recognise someone who matters.",
    "journey": [
      "Begin beside a picnic bench overlooking the coast.",
      "The flask is set down beside the gift and the sealed letter slides forward.",
      "The letter opens with your message for International Men's Day."
    ]
  },
  "grandparents-day": {
    "title": "Stories Over Tea",
    "sellingPoint": "Bring generations together around a familiar tea table.",
    "journey": [
      "Two veranda chairs frame a tea set and a closed family album.",
      "The album opens to decorative pages, leaving space for optional client-supplied memories.",
      "The last page becomes your Grandparents' Day greeting or family invitation."
    ]
  },
  "friendship-day": {
    "title": "A Seat Saved for You",
    "sellingPoint": "Save a seat for a friend at the next get-together.",
    "journey": [
      "Wander into a garden corner with colourful chairs, mugs and a board game.",
      "A mug is filled and set at the one empty chair, saving it for your guest.",
      "A small card turns over to show your friendship message or gathering details."
    ]
  },
  "childrens-day": {
    "title": "Adventures on the Page",
    "sellingPoint": "A playful paper journey for a celebration full of curiosity.",
    "journey": [
      "Explore a reading corner with blocks, a toy boat and an open picture book.",
      "The boat follows an illustrated route across the book as the kite lifts slightly beside it.",
      "The page turns to your Children's Day invitation or greeting."
    ]
  },
  "teachers-day": {
    "title": "Beyond the Classroom",
    "sellingPoint": "Say thank you through the small things that make a classroom familiar.",
    "journey": [
      "Sit down in a quiet classroom after the lesson has ended.",
      "A notebook opens beside the pencils and flowers, revealing a tucked-in thank-you card.",
      "Your message appears on the card while the classroom remains softly lit behind it."
    ]
  },
  "proposal": {
    "title": "One Small Question",
    "sellingPoint": "Build anticipation around a small box and a personal question.",
    "journey": [
      "Follow the garden path to a bench overlooking the lagoon at sunset.",
      "The ring box opens slowly beside a sealed note, keeping its scale small and intimate.",
      "The note unfolds to reveal the question or message you have chosen."
    ]
  },
  "engagement": {
    "title": "The Next Chapter",
    "sellingPoint": "Let two rings introduce the celebration to come.",
    "journey": [
      "Arrive at a veranda table prepared for a small celebration.",
      "The velvet box opens to reveal two rings before the view moves toward the waiting letter.",
      "Your engagement announcement or invitation unfolds beside the flowers."
    ]
  },
  "wedding-anniversary": {
    "title": "Still Us",
    "sellingPoint": "Return to a table for two and the memories you choose to share.",
    "journey": [
      "Settle at a candlelit anniversary table overlooking the sunset.",
      "The view moves past the small cake to two rings resting on a folded napkin.",
      "The napkin opens around a card carrying your anniversary message or celebration details."
    ]
  },
  "vow-renewal": {
    "title": "Once More, Together",
    "sellingPoint": "Invite loved ones into a quiet promise made again.",
    "journey": [
      "Walk toward two chairs beneath a simple beachside flower arch.",
      "The view passes between the chairs and settles on the small table facing the sea.",
      "A letter opens with your renewed vows or the details of your gathering."
    ]
  },
  "milestone-birthday": {
    "title": "A Year to Remember",
    "sellingPoint": "Give a milestone birthday its own moment in the spotlight.",
    "journey": [
      "Enter a warm library room with a tiered cake and carefully wrapped gifts.",
      "A ribbon loosens from the smallest gift as the candle catches the light.",
      "The sealed envelope beside the cake opens on the chosen age, birthday wish or celebration invitation."
    ]
  },
  "graduation": {
    "title": "The Tassel Turns",
    "sellingPoint": "Turn a hard-won diploma into the invitation for what comes next.",
    "journey": [
      "Approach a desk where a graduation cap rests beside a rolled diploma.",
      "The tassel swings aside and the diploma ribbon unfastens.",
      "The paper unrolls into your graduation announcement, invitation or congratulations."
    ]
  },
  "academic-achievement": {
    "title": "Well Earned",
    "sellingPoint": "Make the work behind an achievement feel recognised.",
    "journey": [
      "A reading lamp lights a study desk with books and a certificate folder.",
      "The gold star paperweight slides aside and the folder opens.",
      "Your achievement message appears inside, with space for the result or milestone you choose."
    ]
  },
  "new-job": {
    "title": "A New Desk Awaits",
    "sellingPoint": "Celebrate a fresh start with a welcoming first-day scene.",
    "journey": [
      "Arrive at a tidy desk beside a bright window.",
      "The notebook opens and a pen rolls gently into place beside the sealed letter.",
      "The letter opens with your new-job announcement, congratulations or gathering invitation."
    ]
  },
  "promotion": {
    "title": "Moving Forward",
    "sellingPoint": "Mark the next step with a reveal that feels considered and personal.",
    "journey": [
      "Evening light falls across an office desk and closed leather portfolio.",
      "The portfolio clasp opens, revealing a neatly placed note inside.",
      "Your promotion announcement or congratulations unfolds over the desk."
    ]
  },
  "retirement": {
    "title": "Time of Your Own",
    "sellingPoint": "Mark the start of slower, sunnier days.",
    "journey": [
      "Move out onto a peaceful seaside veranda.",
      "The sun hat is set aside and the open book's pages turn to an illustrated coastal route.",
      "Your retirement message or celebration details appear at the start of that route."
    ]
  },
  "pregnancy-announcement": {
    "title": "A Little Secret",
    "sellingPoint": "Share the news gently, with one tiny clue before the reveal.",
    "journey": [
      "Warm window light falls on knitted booties beside a cream envelope.",
      "The view moves closer to the tiny pair, then the envelope seal gently releases.",
      "Your pregnancy announcement opens, letting your chosen words deliver the news."
    ]
  },
  "baby-shower": {
    "title": "A Bunny and a Bow",
    "sellingPoint": "Build a warm welcome around a small gift and a shared celebration.",
    "journey": [
      "Join a garden gathering with a small cake, gifts and a soft toy bunny.",
      "A ribbon opens on a gift beside the toy, revealing a folded invitation.",
      "The invitation rises with your baby-shower details and the wording you choose."
    ]
  },
  "gender-reveal": {
    "title": "Pink or Blue?",
    "sellingPoint": "Keep the surprise concealed until your chosen reveal moment.",
    "journey": [
      "Approach a large gift box tied with a pink and blue ribbon, beside a cake in the dusk garden.",
      "The ribbon loosens and the lid lifts only when the planned reveal begins.",
      "Your chosen reveal treatment and message appear inside; the exact effect is agreed before development."
    ]
  },
  "newborn": {
    "title": "The Cradle by the Window",
    "sellingPoint": "Introduce a new arrival with a quiet, tender reveal.",
    "journey": [
      "Morning light reaches an empty woven cradle and a neatly folded blanket.",
      "The view turns from the tiny socks toward the waiting announcement envelope.",
      "Your baby's name and the details you choose to share appear on the card."
    ]
  },
  "naming-ceremony": {
    "title": "A Name to Cherish",
    "sellingPoint": "Let a name become the focus of a meaningful family gathering.",
    "journey": [
      "Approach a courtyard table with flowers, folded cloth and a blank place card.",
      "The cloth folds back and the card turns toward the viewer.",
      "Your chosen name is revealed first, followed by the ceremony invitation."
    ]
  },
  "baptism": {
    "title": "A Gentle Blessing",
    "sellingPoint": "A peaceful chapel setting for a personal ceremony invitation.",
    "journey": [
      "Enter a sunlit chapel and approach the baptismal font respectfully.",
      "The view pauses beside the candle and white flowers, then turns to a folded invitation.",
      "Your christening or baptism details open on the card, separate from the font."
    ]
  },
  "housewarming": {
    "title": "The Door Is Open",
    "sellingPoint": "Give guests their first welcome before they reach your new home.",
    "journey": [
      "Begin outside an open front door with a small gift waiting inside.",
      "A key turns on its ring as the view moves through the entrance into the living room.",
      "A welcome card on the console opens with your housewarming details."
    ]
  },
  "family-reunion": {
    "title": "Around One Table",
    "sellingPoint": "Make the invitation feel like coming back to a place together.",
    "journey": [
      "Follow the garden toward a shared table beneath a mango tree.",
      "The view moves along the place settings and stops at a seat left for the guest.",
      "Their place card opens into your reunion invitation or family message."
    ]
  },
  "dinner-party": {
    "title": "An Evening at Ours",
    "sellingPoint": "Set the mood for dinner before the first guest arrives.",
    "journey": [
      "Step into a room with a table set for four and the evening view beyond.",
      "A candle is lit and the nearest napkin unfolds to reveal a menu-style card.",
      "The card presents your dinner invitation and any details you want guests to know."
    ]
  },
  "barbecue": {
    "title": "See You in the Garden",
    "sellingPoint": "A relaxed invitation with the atmosphere of a backyard evening.",
    "journey": [
      "Smoke rises from a garden barbecue beside a ready picnic table.",
      "Skewers turn on the open grill, then the view drifts toward the picnic table.",
      "A card propped by the fruit bowl reveals your barbecue invitation."
    ]
  },
  "garden-party": {
    "title": "Under the Greenery",
    "sellingPoint": "Pour the tea, then share the details of your garden gathering.",
    "journey": [
      "Follow the bunting through a leafy garden toward a tea table.",
      "A teapot pours into a cup as the view settles among the flowers.",
      "A folded card beside the pastries opens with your garden-party details."
    ]
  },
  "picnic": {
    "title": "Meet by the Lagoon",
    "sellingPoint": "Invite guests into a sunny escape with room to unwind.",
    "journey": [
      "Approach a picnic blanket in the shade beside the lagoon.",
      "The basket lid opens and the cloth inside is folded back.",
      "A tucked-in invitation appears with your picnic plans and meeting details."
    ]
  },
  "game-night": {
    "title": "Your Move",
    "sellingPoint": "Turn the invitation itself into the opening move of game night.",
    "journey": [
      "Enter a cosy room with a board game, mugs and snacks on the table.",
      "A die rolls and a playing piece follows a short path to the centre square.",
      "The square flips into a card with your game-night invitation."
    ]
  },
  "farewell": {
    "title": "Until Next Time",
    "sellingPoint": "Make a goodbye feel like a promise to meet again.",
    "journey": [
      "Arrive on a harbour terrace where a suitcase waits beside a blanket-draped chair.",
      "The lantern brightens and the note on the small table is lifted toward you.",
      "Your farewell message or gathering invitation opens against the sunset."
    ]
  },
  "welcome-home": {
    "title": "Back Where You Belong",
    "sellingPoint": "A warm doorway reveal for someone you are glad to see again.",
    "journey": [
      "Begin at the entrance after dark, with a travel bag just inside.",
      "The door opens wider and warm light leads toward the table prepared within.",
      "A welcome card rises from the table with your message or homecoming invitation."
    ]
  },
  "thank-you": {
    "title": "A Note of Thanks",
    "sellingPoint": "Give a simple thank-you the care of a gift.",
    "journey": [
      "Move toward a bouquet and a sealed letter in warm window light.",
      "The wax seal lifts from the letter, with the twine-tied bouquet resting beside it.",
      "Your personal thank-you unfolds, with the flowers kept beside the page."
    ]
  },
  "congratulations": {
    "title": "Here's to You",
    "sellingPoint": "Mark someone's good news with a celebration of its own.",
    "journey": [
      "Arrive at a table with a wrapped gift and two sparkling drinks.",
      "The gold bow loosens and the red envelope beside the gift slides forward.",
      "The envelope opens on your congratulations, keeping the achievement in your own words."
    ]
  },
  "encouragement": {
    "title": "A Step Ahead",
    "sellingPoint": "Offer a quiet reminder that there is more ahead.",
    "journey": [
      "Follow a short garden path toward a closed gate in the early light.",
      "The view rests on the open gateway as the sunrise brightens, then turns to the letter on the bench.",
      "The letter unfolds with your words of encouragement; nothing asks the recipient to respond."
    ]
  },
  "thinking-of-you": {
    "title": "Across the Rain",
    "sellingPoint": "Send a little warmth without needing a special occasion.",
    "journey": [
      "Settle beside a rainy window with tea and a frangipani bloom.",
      "The view turns from the rain toward a letter on the cushioned seat.",
      "Your thinking-of-you message opens while the rain stays gently in the background."
    ]
  },
  "get-well": {
    "title": "Breakfast in Bed",
    "sellingPoint": "Bring a gentle message of care into a quiet room.",
    "journey": [
      "Morning light reaches a bedside tray with tea, fruit and flowers.",
      "The card lifts from the tray as the curtain moves softly by the window.",
      "Your get-well wish opens without celebration effects or a request for a reply."
    ]
  }
};
