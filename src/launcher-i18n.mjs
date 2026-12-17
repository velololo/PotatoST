const labels = {
    ru: {
        launch: 'PotatoST · Чистить картошку',
        error: 'Не удалось открыть PotatoST. Проверьте установку расширения и перезагрузите страницу.',
    },
    en: {
        launch: 'PotatoST · Peel potatoes',
        error: 'Could not open PotatoST. Check the extension installation and reload the page.',
    },
};

export function launcherText(locale) {
    return /^ru\b/i.test(locale) ? labels.ru : labels.en;
}
