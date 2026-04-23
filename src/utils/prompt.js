import inquirer from "inquirer";
import { fatal, forceExit } from "./log.js";

export async function ask(questions) {
    try {
        return await inquirer.prompt(questions);
    } catch (e) {
        forceExit(e);
        fatal(e)
    }
}