import inquirer from "inquirer";
import { absPath, package_json_path } from "../utils/paths.js";
import { safeKapType, readPackageJSON, updatePackageJSON } from "../utils/package-json.js";
import { fatal, forceExit } from "../utils/log.js";
import { ask, askRule } from "../utils/prompt.js";
import { writeJSON } from "../utils/fs.js";

export async function edit(cwd = process.cwd()) {
    cwd = absPath(cwd);

    try {
        const type = await safeKapType(cwd);
        if (!type) throw new Error(`[invalid project] not edited. Try "kap init" first`);



        const package_json = await readPackageJSON(cwd);

        const project_questions = [
            {
                name: 'name',
                message: `${type} name:`,
                default: package_json.name
            },
            {
                name: 'version',
                message: `${type} version:`,
                default: package_json.version
            },

        ];

        const updated = await ask(project_questions);
        package_json.name = updated.name;
        package_json.version = updated.version;

        if (type === 'package') {
            while (true) {
                const { choice } = await ask([{
                    name: 'choice',
                    message: 'edit rules?',
                    type: 'select',
                    choices: ['edit existing', 'add new', 'delete', 'save edits?']
                }]);

                if (choice === 'save edits?') break;


                switch (choice) {
                    case 'edit existing':
                        const rules = package_json.rules;
                        for (let i = 0; i < rules.length; i++) {
                            const { match, to, onConflict, repeat } = await askRule(rules[i]);

                            let patterns = match.split(',').map(p => p.trim());

                            rules[i] = { match: patterns, to, onConflict };
                            if (!repeat) break;
                        }
                        break;
                    case 'add new':
                        while (true) {
                            const { match, to, onConflict, repeat } = await askRule();
                            let patterns = match.split(',').map(p => p.trim());

                            package_json.rules.push({ match: patterns, to, onConflict });
                            if (!repeat) break;
                        }
                        break;
                    case 'delete':
                        let options = package_json.rules.map(formatObj);
                        const ans = await ask([{
                            name: 'list',
                            type: 'checkbox',
                            message: 'Which rules to delete',
                            choices: !options.length ? ['No rules to delete'] : options
                        }])

                        package_json.rules = package_json.rules.filter(r => isPresentInArray(ans.list, formatObj(r)));
                        break;

                }
            }


            await writeJSON(package_json_path(), package_json, { force: true })
        }

    } catch (e) {
        fatal(e)
    }




}



function formatObj(obj) {
    return Object.entries(obj).map(pair => pair.join(': ')).join(', ')
}

function isPresentInArray(arr = [], elm) {
    return arr.indexOf(elm) !== -1
}