export declare const registry: {
    readonly analytical: {
        readonly id: 'analytical';
        readonly label: 'Analytical grid';
        readonly provider: 'Built-in';
        readonly description: 'Network-free coordinate grid for private operational overlays.';
        readonly style_url: null;
        readonly network: false;
        readonly self_hostable: true;
    };
    readonly 'openfreemap-dark': {
        readonly id: 'openfreemap-dark';
        readonly label: 'OpenFreeMap Dark';
        readonly provider: 'OpenFreeMap';
        readonly description: 'Dark general-purpose OpenStreetMap basemap.';
        readonly style_url: 'https://tiles.openfreemap.org/styles/dark';
        readonly network: true;
        readonly documentation_url: 'https://openfreemap.org/quick_start/';
        readonly self_hostable: true;
    };
    readonly 'openfreemap-liberty': {
        readonly id: 'openfreemap-liberty';
        readonly label: 'OpenFreeMap Liberty';
        readonly provider: 'OpenFreeMap';
        readonly description: 'Balanced general-purpose OpenStreetMap basemap.';
        readonly style_url: 'https://tiles.openfreemap.org/styles/liberty';
        readonly network: true;
        readonly documentation_url: 'https://openfreemap.org/quick_start/';
        readonly self_hostable: true;
    };
    readonly 'openfreemap-positron': {
        readonly id: 'openfreemap-positron';
        readonly label: 'OpenFreeMap Positron';
        readonly provider: 'OpenFreeMap';
        readonly description: 'Low-contrast light basemap for data-heavy overlays.';
        readonly style_url: 'https://tiles.openfreemap.org/styles/positron';
        readonly network: true;
        readonly documentation_url: 'https://openfreemap.org/quick_start/';
        readonly self_hostable: true;
    };
    readonly 'versatiles-eclipse': {
        readonly id: 'versatiles-eclipse';
        readonly label: 'VersaTiles Eclipse';
        readonly provider: 'VersaTiles';
        readonly description: 'Dark OpenStreetMap basemap from the VersaTiles public stack.';
        readonly style_url: 'https://tiles.versatiles.org/assets/styles/eclipse/style.json';
        readonly network: true;
        readonly documentation_url: 'https://docs.versatiles.org/guides/use_tiles_versatiles_org';
        readonly self_hostable: true;
    };
    readonly 'versatiles-graybeard': {
        readonly id: 'versatiles-graybeard';
        readonly label: 'VersaTiles Graybeard';
        readonly provider: 'VersaTiles';
        readonly description: 'Neutral grayscale OpenStreetMap basemap for dense overlays.';
        readonly style_url: 'https://tiles.versatiles.org/assets/styles/graybeard/style.json';
        readonly network: true;
        readonly documentation_url: 'https://docs.versatiles.org/guides/use_tiles_versatiles_org';
        readonly self_hostable: true;
    };
};
