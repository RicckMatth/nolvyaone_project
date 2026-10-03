const fs = require('fs');
const html = fs.readFileSync('resources/NolvyaOne.server.html', 'utf8');
const scriptMatch = html.match(/<script.*?>([\s\S]*?)<\/script>/g);
if (scriptMatch && scriptMatch.length > 0) {
    const js = scriptMatch[scriptMatch.length - 1].replace(/<script.*?>/,'').replace('</script>','');
    fs.writeFileSync('test.js', js);
}
