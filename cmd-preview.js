const cmdText = document.getElementById("cmd-text");
const cmdScreen = document.querySelector(".cmd-screen");

if (cmdText && cmdScreen) {
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    // Texte exact de la démonstration
    const transcript = [
        { text: "Enter name: cam", typed: true },
        { text: "" },
        { text: "Hello, cam" },
        { text: "" },
        { text: "###   MAIN MENU   ###" },
        { text: "" },
        { text: "1.Host" },
        { text: "2.Join" },
        { text: "0.Return" },
        { text: "Enter your choice: 1", typed: true },
        { text: "" },
        { text: "Found Box : CamBox" },
        { text: "" },
        { text: "Attempt to open the port : 11111 ..." },
        { text: "Failed to open port 11111" },
        { text: "Attempt to open the port : 11112 ..." },
        { text: "Failed to open port 11112" },
        { text: "Attempt to open the port : 11113 ..." },
        { text: "" },
        { text: "Port 11113 is now open" },
        { text: "" },
        { text: "Connection code : 123.456.78.90:11113" },
        { text: "" },
        { text: "###   CHAT   ###" },
        { text: "" },
        { text: "Enter message : test", typed: true },
        { text: "test" },
        { text: "[era] entered chat" },
        { text: "Enter message : hi", typed: true },
        { text: "hi" },
        { text: "[era] : hi" },
        { text: "Enter message : /help", typed: true },
        { text: "" },
        { text: "# Command list #" },
        { text: "/help" },
        { text: "/import" },
        { text: "/players" },
        { text: "/console" },
        { text: "/exit" },
        { text: "" },
        { text: "Enter message : /exit", typed: true },
        { text: "Leaving ..." },
        { text: "Closing port 11113" },
        { text: "Port closed with success" },
        { text: "" },
        { text: "###   MAIN MENU   ###" },
        { text: "" },
        { text: "1.Host" },
        { text: "2.Join" },
        { text: "0.Return" },
        { text: "Enter your choice: 0", typed: true },
        { text: "" },
        { text: "Appuyez sur une touche pour continuer..." }
    ];

    const pauses = {
        choice: 2048,
        port: 2048,
        closing: 1024
    };

    function waitForKeyPress() {
        return new Promise((resolve) => {
            const onKeyDown = (event) => {
                document.removeEventListener("keydown", onKeyDown);
                resolve();
            };

            document.addEventListener("keydown", onKeyDown);
        });
    }

    async function playAnimation() {
        cmdText.textContent = "";

        for (const line of transcript) {
            if (line.typed) {
                const prompts = ["Enter name: ", "Enter your choice: ", "Enter message : "];

                const prompt = prompts.find((p) => line.text.startsWith(p));

                if (prompt) {
                    // Affiche l'invite instantanément
                    cmdText.textContent += prompt;

                    // Anime uniquement la saisie
                    const userInput = line.text.slice(prompt.length);

                    for (const char of userInput) {
                        cmdText.textContent += char;
                        cmdScreen.scrollTop = cmdScreen.scrollHeight;
                        await sleep(450);
                    }
                } else {
                    cmdText.textContent += line.text;
                }
            } else {
                await sleep(180);

                // Afficher immédiatement la ligne
                cmdText.textContent += line.text + "\n";
                cmdScreen.scrollTop = cmdScreen.scrollHeight;

                // Pause après le choix Host
                if (line.text === "Enter your choice: 1") {
                    await sleep(pauses.choice);
                }

                // Pause après les tentatives d'ouverture de port
                if (line.text.startsWith("Attempt to open the port :")) {
                    await sleep(pauses.port);
                }

                // Pause après la fermeture du port
                if (line.text === "Closing port 11113") {
                    await sleep(pauses.closing);
                }

                continue;
            }

            cmdText.textContent += "\n";
            cmdScreen.scrollTop = cmdScreen.scrollHeight;
        }

        // Pause avant de recommencer
        //await sleep(4500);
        //playAnimation();
    }

    async function loopAnimation() {
        while (true) {
            await playAnimation();
            await waitForKeyPress();
        }
    }

    loopAnimation();
}
