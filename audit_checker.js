const fs = require('fs');
const path = require('path');

const publicDir = path.join(__dirname, 'site', 'public');
const files = fs.readdirSync(publicDir).filter(f => f.endsWith('.html'));

console.log("=== SCANNING FOR ACCESSIBILITY (a11y) & SECURITY ISSUES ===\n");

files.forEach(file => {
    const filePath = path.join(publicDir, file);
    const content = fs.readFileSync(filePath, 'utf8');
    console.log(`Scanning: ${file}...`);
    
    // 1. Check for images without alt tags
    const imgMatches = content.match(/<img[^>]*>/g) || [];
    imgMatches.forEach(img => {
        if (!img.includes('alt=') && !img.includes('data-alt=')) {
            console.log(`  [a11y] Missing alt attribute in image: ${img}`);
        }
    });

    // 2. Check for inputs without id
    const inputMatches = content.match(/<input[^>]*>/g) || [];
    inputMatches.forEach(input => {
        if (!input.includes('id=')) {
            console.log(`  [a11y] Input missing id: ${input}`);
        }
    });

    // 3. Check for buttons without labels or aria-labels
    const buttonMatches = content.match(/<button[^>]*>/g) || [];
    buttonMatches.forEach(button => {
        // If button has no inner text or is icon-only and has no aria-label
        const isIconOnly = button.includes('material-symbols-outlined') || button.includes('&times;') || button.includes('&#215;');
        if (isIconOnly && !button.includes('aria-label=') && !button.includes('aria-labelledby=')) {
            console.log(`  [a11y] Icon/Close button missing aria-label: ${button}`);
        }
    });

    // 4. Check for unassociated labels (for attributes that don't match any input id)
    const labelMatches = content.match(/<label[^>]*>[^<]*<\/label>/g) || [];
    labelMatches.forEach(label => {
        const forMatch = label.match(/for="([^"]+)"/);
        if (!forMatch) {
            console.log(`  [a11y] Label missing 'for' attribute: ${label}`);
        } else {
            const id = forMatch[1];
            if (!content.includes(`id="${id}"`) && !content.includes(`id='${id}'`)) {
                console.log(`  [a11y] Label 'for="${id}"' does not match any input id!`);
            }
        }
    });

    // 5. Check for inline script tags or raw user-input renderings
    const innerHTMLMatches = content.match(/innerHTML\s*=\s*[^;]+/g) || [];
    innerHTMLMatches.forEach(match => {
        if (!match.includes('escapeHTML') && !match.includes('formatAssistantMessage') && !match.includes('cleanContent')) {
            console.log(`  [security] Potential unsafe innerHTML assignment: ${match}`);
        }
    });
});

console.log("\nScan complete.");
