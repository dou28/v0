// Vrai Figma Engine - Drag & Drop + Panneau de propriétés
// Alt+D pour activer

interface ElementStyle {
  top: string;
  left: string;
  backgroundColor: string;
  borderRadius: string;
  fontSize: string;
  selector: string;
}

export class FigmaEngine {
  private isActive = false;
  private selectedElement: HTMLElement | null = null;
  private isDragging = false;
  private dragOffset = { x: 0, y: 0 };
  private propertyPanel: HTMLDivElement | null = null;
  private overlay: HTMLDivElement | null = null;

  constructor() {
    this.setupKeyboardShortcut();
  }

  // Raccourci Alt+D
  private setupKeyboardShortcut(): void {
    document.addEventListener('keydown', (e) => {
      if (e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        this.toggle();
      }

      if (e.key === 'Escape' && this.isActive) {
        this.deactivate();
      }
    });
  }

  toggle(): void {
    if (this.isActive) {
      this.deactivate();
    } else {
      this.activate();
    }
  }

  activate(): void {
    this.isActive = true;
    document.body.style.cursor = 'crosshair';
    
    this.showIndicator('Mode Figma activé (Alt+D pour quitter)');
    
    document.addEventListener('click', this.handleClick, true);
    document.addEventListener('mousedown', this.handleMouseDown, true);
    document.addEventListener('mousemove', this.handleMouseMove);
    document.addEventListener('mouseup', this.handleMouseUp);
  }

  deactivate(): void {
    this.isActive = false;
    document.body.style.cursor = '';
    
    this.hideIndicator();
    this.removeOverlay();
    this.closePropertyPanel();
    
    document.removeEventListener('click', this.handleClick, true);
    document.removeEventListener('mousedown', this.handleMouseDown, true);
    document.removeEventListener('mousemove', this.handleMouseMove);
    document.removeEventListener('mouseup', this.handleMouseUp);
  }

  // === DRAG & DROP ===

  private handleMouseDown = (e: MouseEvent): void => {
    if (!this.isActive) return;
    
    const element = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    if (!element || element === document.body || element === document.documentElement) return;

    e.preventDefault();
    e.stopPropagation();

    this.selectedElement = element;
    this.isDragging = true;

    // Rendre l'élément fixed pour pouvoir le déplacer librement
    const computedStyle = window.getComputedStyle(element);
    if (computedStyle.position !== 'fixed') {
      const rect = element.getBoundingClientRect();
      element.style.position = 'fixed';
      element.style.top = `${rect.top}px`;
      element.style.left = `${rect.left}px`;
      element.style.margin = '0';
    }

    const rect = element.getBoundingClientRect();
    this.dragOffset = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };

    element.style.cursor = 'grabbing';
    element.style.zIndex = '99999999';
  };

  private handleMouseMove = (e: MouseEvent): void => {
    if (!this.isActive) return;

    if (this.isDragging && this.selectedElement) {
      e.preventDefault();
      
      const newLeft = e.clientX - this.dragOffset.x;
      const newTop = e.clientY - this.dragOffset.y;

      this.selectedElement.style.left = `${newLeft}px`;
      this.selectedElement.style.top = `${newTop}px`;
    } else {
      // Surligner l'élément survolé
      const element = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
      if (element && element !== document.body) {
        this.highlightElement(element);
      }
    }
  };

  private handleMouseUp = (e: MouseEvent): void => {
    if (!this.isActive) return;

    if (this.isDragging && this.selectedElement) {
      e.preventDefault();
      e.stopPropagation();

      this.selectedElement.style.cursor = '';
      
      // Auto-save CSS
      this.saveElementStyle(this.selectedElement);
      
      this.isDragging = false;
    }
  };

  // === CLICK POUR PROPRIÉTÉS ===

  private handleClick = (e: MouseEvent): void => {
    if (!this.isActive || this.isDragging) return;
    
    e.preventDefault();
    e.stopPropagation();

    const element = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement;
    if (element && element !== document.body) {
      this.selectElement(element);
      this.showPropertyPanel(element);
    }
  };

  // === SURLIGNAGE ===

  private highlightElement(element: HTMLElement): void {
    if (!this.overlay) {
      this.overlay = document.createElement('div');
      this.overlay.style.position = 'fixed';
      this.overlay.style.border = '2px solid #3b82f6';
      this.overlay.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
      this.overlay.style.pointerEvents = 'none';
      this.overlay.style.zIndex = '99999998';
      this.overlay.style.transition = 'all 0.1s ease';
      document.body.appendChild(this.overlay);
    }

    const rect = element.getBoundingClientRect();
    this.overlay.style.left = `${rect.left}px`;
    this.overlay.style.top = `${rect.top}px`;
    this.overlay.style.width = `${rect.width}px`;
    this.overlay.style.height = `${rect.height}px`;
  }

  private removeOverlay(): void {
    if (this.overlay) {
      this.overlay.remove();
      this.overlay = null;
    }
  }

  private selectElement(element: HTMLElement): void {
    this.selectedElement = element;
  }

  // === PANNEAU DE PROPRIÉTÉS ===

  private showPropertyPanel(element: HTMLElement): void {
    this.closePropertyPanel();

    const panel = document.createElement('div');
    panel.id = 'figma-property-panel';
    panel.style.position = 'fixed';
    panel.style.top = '0';
    panel.style.right = '0';
    panel.style.width = '320px';
    panel.style.height = '100vh';
    panel.style.backgroundColor = '#1f2937';
    panel.style.color = 'white';
    panel.style.boxShadow = '-4px 0 20px rgba(0,0,0,0.5)';
    panel.style.zIndex = '100000000';
    panel.style.overflowY = 'auto';
    panel.style.fontFamily = 'system-ui, -apple-system, sans-serif';

    // Header
    const header = document.createElement('div');
    header.style.padding = '20px';
    header.style.borderBottom = '1px solid #374151';
    header.style.backgroundColor = '#111827';

    const title = document.createElement('h3');
    title.textContent = element.tagName.toLowerCase();
    title.style.margin = '0';
    title.style.fontSize = '18px';
    title.style.fontWeight = 'bold';
    title.style.color = '#60a5fa';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✖';
    closeBtn.style.position = 'absolute';
    closeBtn.style.top = '20px';
    closeBtn.style.right = '20px';
    closeBtn.style.background = '#ef4444';
    closeBtn.style.border = 'none';
    closeBtn.style.color = 'white';
    closeBtn.style.width = '32px';
    closeBtn.style.height = '32px';
    closeBtn.style.borderRadius = '6px';
    closeBtn.style.cursor = 'pointer';
    closeBtn.style.fontSize = '16px';
    closeBtn.onclick = () => this.closePropertyPanel();

    header.appendChild(title);
    header.appendChild(closeBtn);
    panel.appendChild(header);

    // Content
    const content = document.createElement('div');
    content.style.padding = '20px';

    const computedStyle = window.getComputedStyle(element);

    // === COULEUR DE FOND ===
    this.addColorPicker(content, 'Couleur de fond', element, computedStyle.backgroundColor);

    // === ARRONDI ===
    this.addSlider(content, 'Arrondi (Border Radius)', element, 'borderRadius', 
      parseInt(computedStyle.borderRadius) || 0, 0, 50, 'px');

    // === TAILLE DE POLICE ===
    this.addSlider(content, 'Taille de police', element, 'fontSize', 
      parseInt(computedStyle.fontSize) || 16, 10, 48, 'px');

    // === ESPACEMENT ===
    this.addSlider(content, 'Padding', element, 'padding', 
      parseInt(computedStyle.padding) || 0, 0, 100, 'px');

    // === OPACITÉ ===
    this.addSlider(content, 'Opacité', element, 'opacity', 
      parseFloat(computedStyle.opacity) || 1, 0, 1, '', 0.01);

    // === POSITION (si fixed) ===
    if (computedStyle.position === 'fixed') {
      this.addSlider(content, 'Position Top', element, 'top', 
        parseInt(computedStyle.top) || 0, 0, window.innerHeight, 'px');
      
      this.addSlider(content, 'Position Left', element, 'left', 
        parseInt(computedStyle.left) || 0, 0, window.innerWidth, 'px');
    }

    // Bouton Save
    const saveBtn = document.createElement('button');
    saveBtn.textContent = '💾 Sauvegarder les styles';
    saveBtn.style.width = '100%';
    saveBtn.style.padding = '12px';
    saveBtn.style.marginTop = '20px';
    saveBtn.style.background = '#10b981';
    saveBtn.style.border = 'none';
    saveBtn.style.color = 'white';
    saveBtn.style.borderRadius = '6px';
    saveBtn.style.cursor = 'pointer';
    saveBtn.style.fontSize = '14px';
    saveBtn.style.fontWeight = '600';
    saveBtn.onclick = () => this.saveElementStyle(element);

    content.appendChild(saveBtn);
    panel.appendChild(content);

    document.body.appendChild(panel);
    this.propertyPanel = panel;
  }

  private addColorPicker(container: HTMLElement, label: string, element: HTMLElement, currentColor: string): void {
    const section = document.createElement('div');
    section.style.marginBottom = '20px';

    const labelEl = document.createElement('label');
    labelEl.textContent = label;
    labelEl.style.display = 'block';
    labelEl.style.marginBottom = '8px';
    labelEl.style.fontSize = '13px';
    labelEl.style.fontWeight = '500';
    labelEl.style.color = '#9ca3af';

    const input = document.createElement('input');
    input.type = 'color';
    input.value = this.rgbToHex(currentColor);
    input.style.width = '100%';
    input.style.height = '40px';
    input.style.border = 'none';
    input.style.borderRadius = '6px';
    input.style.cursor = 'pointer';

    input.oninput = () => {
      element.style.backgroundColor = input.value;
    };

    section.appendChild(labelEl);
    section.appendChild(input);
    container.appendChild(section);
  }

  private addSlider(container: HTMLElement, label: string, element: HTMLElement, property: string, 
                    current: number, min: number, max: number, unit: string = '', step: number = 1): void {
    const section = document.createElement('div');
    section.style.marginBottom = '20px';

    const labelEl = document.createElement('label');
    labelEl.style.display = 'flex';
    labelEl.style.justifyContent = 'space-between';
    labelEl.style.marginBottom = '8px';
    labelEl.style.fontSize = '13px';
    labelEl.style.fontWeight = '500';
    labelEl.style.color = '#9ca3af';

    const labelText = document.createElement('span');
    labelText.textContent = label;

    const valueDisplay = document.createElement('span');
    valueDisplay.textContent = `${current}${unit}`;
    valueDisplay.style.color = '#60a5fa';

    labelEl.appendChild(labelText);
    labelEl.appendChild(valueDisplay);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = min.toString();
    slider.max = max.toString();
    slider.step = step.toString();
    slider.value = current.toString();
    slider.style.width = '100%';
    slider.style.height = '6px';
    slider.style.borderRadius = '3px';
    slider.style.cursor = 'pointer';
    slider.style.accentColor = '#3b82f6';

    slider.oninput = () => {
      const value = slider.value;
      valueDisplay.textContent = `${value}${unit}`;
      (element.style as any)[property] = `${value}${unit}`;
    };

    section.appendChild(labelEl);
    section.appendChild(slider);
    container.appendChild(section);
  }

  private rgbToHex(rgb: string): string {
    if (rgb.startsWith('#')) return rgb;
    
    const match = rgb.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    if (!match) return '#000000';

    const r = parseInt(match[1]);
    const g = parseInt(match[2]);
    const b = parseInt(match[3]);

    return '#' + [r, g, b].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('');
  }

  private closePropertyPanel(): void {
    if (this.propertyPanel) {
      this.propertyPanel.remove();
      this.propertyPanel = null;
    }
  }

  // === AUTO-SAVE CSS ===

  private saveElementStyle(element: HTMLElement): void {
    const computedStyle = window.getComputedStyle(element);
    
    const styleData: ElementStyle = {
      selector: this.getElementSelector(element),
      top: element.style.top || computedStyle.top,
      left: element.style.left || computedStyle.left,
      backgroundColor: element.style.backgroundColor || computedStyle.backgroundColor,
      borderRadius: element.style.borderRadius || computedStyle.borderRadius,
      fontSize: element.style.fontSize || computedStyle.fontSize,
    };

    // Sauvegarder dans localStorage
    const savedStyles = JSON.parse(localStorage.getItem('figma-styles') || '{}');
    savedStyles[styleData.selector] = styleData;
    localStorage.setItem('figma-styles', JSON.stringify(savedStyles));

    // Générer CSS
    const css = this.generateCSS(styleData);
    console.log('💾 Style sauvegardé:', css);

    this.showIndicator(`✅ Style sauvegardé pour ${styleData.selector}`);
  }

  private getElementSelector(element: HTMLElement): string {
    if (element.id) return `#${element.id}`;
    
    const classes = Array.from(element.classList).filter(c => !c.startsWith('motion-')).slice(0, 2);
    if (classes.length > 0) return `.${classes.join('.')}`;
    
    return element.tagName.toLowerCase();
  }

  private generateCSS(style: ElementStyle): string {
    return `
${style.selector} {
  position: fixed;
  top: ${style.top};
  left: ${style.left};
  background-color: ${style.backgroundColor};
  border-radius: ${style.borderRadius};
  font-size: ${style.fontSize};
}`;
  }

  // === INDICATEURS ===

  private showIndicator(message: string): void {
    const existing = document.getElementById('figma-indicator');
    if (existing) existing.remove();

    const indicator = document.createElement('div');
    indicator.id = 'figma-indicator';
    indicator.textContent = message;
    indicator.style.position = 'fixed';
    indicator.style.top = '20px';
    indicator.style.left = '50%';
    indicator.style.transform = 'translateX(-50%)';
    indicator.style.backgroundColor = '#1f2937';
    indicator.style.color = 'white';
    indicator.style.padding = '12px 24px';
    indicator.style.borderRadius = '8px';
    indicator.style.boxShadow = '0 4px 20px rgba(0,0,0,0.5)';
    indicator.style.zIndex = '999999999';
    indicator.style.fontSize = '14px';
    indicator.style.fontFamily = 'system-ui';
    indicator.style.fontWeight = '500';
    
    document.body.appendChild(indicator);

    setTimeout(() => {
      indicator.style.opacity = '0';
      indicator.style.transition = 'opacity 0.3s';
      setTimeout(() => indicator.remove(), 300);
    }, 3000);
  }

  private hideIndicator(): void {
    const indicator = document.getElementById('figma-indicator');
    if (indicator) indicator.remove();
  }
}

// Initialisation
let figmaEngineInstance: FigmaEngine | null = null;

export function initFigmaEngine(): void {
  if (!figmaEngineInstance) {
    figmaEngineInstance = new FigmaEngine();
    console.log('🎨 Vrai Moteur Figma initialisé. Alt+D pour activer.');
  }
}

export function getFigmaEngine(): FigmaEngine | null {
  return figmaEngineInstance;
}
