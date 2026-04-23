import inquirer from "inquirer";
import { fatal, forceExit } from "./log.js";

export async function ask(questions) {
    try {
        return await inquirer.prompt(questions);
    } catch (e) {
        forceExit(e);
        fatal(e.message)
    }
}

export async function askRule(rule = {}, message = {}) {
    return await ask([
        {
            name: "match",
            message: "Globe pattern:",
            default: rule?.match || 'src/**'
        },
        {
            name: "to",
            message: "Destination:",
            default: rule?.to || '.'
        },
        {
            name: "onConflict",
            message: "On merge conflict:",
            type: "rawlist",
            choices: ["overwrite", "error", "skip", "backup"],
            default: rule?.onConflict || "overwrite"
        },
        {
            name: "repeat",
            type: "confirm",
            message: message?.confirm || "Continue editing more? :",
            default: false
        },
    ]);
}
