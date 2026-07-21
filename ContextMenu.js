/**
 * 右键菜单组件
 * API: $.menu({ x, y, actions })
 * actions: [{ text, icon?, action?, danger?, children? }]
 */
class ContextMenu {
    constructor() {
        this.$el = null;
        this.currentActions = null;
        this._onDocDown = (e) => {
            if (this.$el && !this.$el[0].contains(e.target)) {
                this.hide();
            }
        };
        this._onKeyDown = (e) => {
            if (e.key === 'Escape') {
                this.hide();
            }
        };
    }

    /**
     * @param {{x:number,y:number,actions:Array}} options
     */
    show(options) {
        this.hide();
        this.currentActions = options.actions;

        this.$el = $(`<div class="context-menu">${this.buildMenuItems(options.actions)}</div>`);
        this.$el.css({ left: `${options.x}px`, top: `${options.y}px` });
        $('body').append(this.$el);

        this.bindMenuEvents();
        this.clampPosition();

        // 延后绑定，避免触发菜单的那次点击立刻关掉
        setTimeout(() => {
            $(document).on('mousedown.contextmenu', this._onDocDown);
            $(document).on('keydown.contextmenu', this._onKeyDown);
        }, 0);
    }

    buildMenuItems(actions, prefix = '') {
        let html = '';

        actions.forEach((action, index) => {
            const key = prefix === '' ? String(index) : `${prefix}-${index}`;

            if (action.children && action.children.length > 0) {
                html += `
                    <div class="context-menu-item has-children">
                        ${action.icon ? `<mdui-icon name="${action.icon}"></mdui-icon>` : ''}
                        <span class="context-menu-label">${action.text}</span>
                        <mdui-icon name="keyboard_arrow_right" class="context-menu-arrow"></mdui-icon>
                        <div class="context-menu">${this.buildMenuItems(action.children, key)}</div>
                    </div>
                `;
            } else {
                const dangerClass = action.danger ? ' danger' : '';
                html += `
                    <div class="context-menu-item${dangerClass}" data-key="${key}">
                        ${action.icon ? `<mdui-icon name="${action.icon}"></mdui-icon>` : ''}
                        <span class="context-menu-label">${action.text}</span>
                    </div>
                `;
            }

            if (index < actions.length - 1 && actions[index + 1].danger) {
                html += '<div class="context-menu-divider"></div>';
            }
        });

        return html;
    }

    bindMenuEvents() {
        this.$el.on('click', '[data-key]', (e) => {
            e.stopPropagation();
            const key = $(e.currentTarget).attr('data-key');
            const action = this.findActionByKey(this.currentActions, key);
            if (action && action.action) {
                action.action();
            }
            this.hide();
        });
    }

    findActionByKey(actions, key) {
        const parts = String(key).split('-').map(Number);
        let list = actions;
        let action = null;

        for (const i of parts) {
            action = list[i];
            if (!action) {
                return null;
            }
            list = action.children || [];
        }

        return action;
    }

    clampPosition() {
        const el = this.$el[0];
        const rect = el.getBoundingClientRect();
        let left = parseFloat(el.style.left);
        let top = parseFloat(el.style.top);

        if (left + rect.width > window.innerWidth) {
            left = Math.max(8, window.innerWidth - rect.width - 8);
        }
        if (top + rect.height > window.innerHeight) {
            top = Math.max(8, window.innerHeight - rect.height - 8);
        }
        if (left < 0) {
            left = 8;
        }
        if (top < 0) {
            top = 8;
        }

        el.style.left = `${left}px`;
        el.style.top = `${top}px`;
    }

    hide() {
        $(document).off('.contextmenu');
        if (this.$el) {
            this.$el.remove();
            this.$el = null;
        }
        this.currentActions = null;
    }

    destroy() {
        this.hide();
    }
}

window.contextMenuInstance = new ContextMenu();

$.menu = function (options) {
    window.contextMenuInstance.show(options);
};
