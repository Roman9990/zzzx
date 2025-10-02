// Инициализация Telegram Web App
const tg = window.Telegram?.WebApp;
if (tg) {
    tg.ready();
    tg.expand();

    // Применяем тему от Telegram
    if (tg.colorScheme === 'light') {
        document.documentElement.style.setProperty('--bg-primary', '#f8fafc');
        document.documentElement.style.setProperty('--text-primary', '#1f2937');
    }
}

// Состояние приложения
let adminsData = {
    available: [],
    offline: []
};

// Инициализация при загрузке
document.addEventListener('DOMContentLoaded', function() {
    loadAdmins();

    // Обновление каждые 5 минут
    setInterval(loadAdmins, 5 * 60 * 1000);
});

// Загрузка админов с бэкенда
async function loadAdmins() {
    try {
        showLoading(true);

        // В реальном проекте здесь будет API запрос к боту
        // Пока возвращаем пустые массивы - админы добавляются только через /add_admin
        const response = {
            available: [],
            offline: []
        };

        adminsData = response;
        renderAdmins(response.available, response.offline);

    } catch (error) {
        console.error('Ошибка загрузки админов:', error);
        renderAdmins([], []);
    } finally {
        showLoading(false);
    }
}

// Отображение админов
function renderAdmins(available, offline) {
    const availableContainer = document.getElementById('available-admins');
    const offlineContainer = document.getElementById('offline-admins');

    // Доступные админы
    if (available.length === 0) {
        availableContainer.innerHTML = `
            <div class="no-admins">
                <i class="fas fa-user-shield" style="font-size: 2rem; margin-bottom: 10px; opacity: 0.5;"></i>
                <p>Нет активных телехранителей</p>
                <p style="font-size: 0.9rem; opacity: 0.7;">Админы добавляются через команду /add_admin</p>
            </div>
        `;
    } else {
        availableContainer.innerHTML = available
            .map((admin, index) => createAdminCard(admin, false, index))
            .join('');
    }

    // Офлайн админы
    if (offline.length === 0) {
        offlineContainer.innerHTML = `
            <div class="no-admins">
                <i class="fas fa-moon" style="font-size: 2rem; margin-bottom: 10px; opacity: 0.5;"></i>
                <p>Нет спящих телехранителей</p>
            </div>
        `;
    } else {
        offlineContainer.innerHTML = offline
            .map((admin, index) => createAdminCard(admin, true, index))
            .join('');
    }

    // Анимация появления карточек
    setTimeout(() => {
        const cards = document.querySelectorAll('.admin-card');
        cards.forEach((card, index) => {
            setTimeout(() => {
                card.style.opacity = '1';
                card.style.transform = 'translateY(0)';
            }, index * 100);
        });
    }, 100);
}

// Создание карточки админа (ТОЛЬКО ТЕГ!)
function createAdminCard(admin, isOffline, index) {
    const statusClass = isOffline ? 'offline' : 'available';
    const buttonText = isOffline ? 'Недоступен' : 'Выбрать';
    const buttonDisabled = isOffline ? 'disabled' : '';

    return `
        <div class="admin-card ${statusClass}" data-admin-id="${admin.id}" style="opacity: 0; transform: translateY(20px);">
            <div class="admin-info">
                <div class="admin-name">#${admin.tag}</div>
            </div>
            <div class="admin-stats">
                <div class="stat-item">
                    <i class="fas fa-comments"></i>
                    <span>${admin.messages_handled || 0}</span>
                </div>
                <div class="stat-item">
                    <i class="fas fa-clock"></i>
                    <span>24/7</span>
                </div>
            </div>
            <button class="select-btn" 
                    onclick="selectAdmin(${admin.id}, '${admin.tag}')" 
                    ${buttonDisabled}>
                <i class="fas fa-paper-plane"></i>
                ${buttonText}
            </button>
        </div>
    `;
}

// Выбор админа с анимированным подтверждением
async function selectAdmin(adminId, adminTag) {
    try {
        showLoadingState(adminId);

        if (window.Telegram?.WebApp) {
            const data = {
                action: 'select_admin',
                admin_id: adminId,
                admin_tag: adminTag,  // передаём только тег
                timestamp: Date.now()
            };

            // Отправляем данные боту
            window.Telegram.WebApp.sendData(JSON.stringify(data));

            // Показываем подтверждение
            showSuccessMessage(adminTag);

        } else {
            throw new Error('Telegram Web App API недоступно');
        }

    } catch (error) {
        console.error('Ошибка при выборе администратора:', error);
        showErrorMessage();
    }
}

// Показать состояние загрузки кнопки
function showLoadingState(adminId) {
    const button = document.querySelector(`[data-admin-id="${adminId}"] .select-btn`);
    if (button && !button.disabled) {
        button.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Отправка...';
        button.disabled = true;
    }
}

// Показать уведомление об успехе
function showSuccessMessage(adminTag) {
    const notification = document.createElement('div');
    notification.className = 'success-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-check-circle"></i>
            <div class="notification-text">
                <h4>Телехранитель выбран!</h4>
                <p>Данные переданы боту. Админ #${adminTag} уведомлен</p>
            </div>
        </div>
    `;

    document.body.appendChild(notification);

    // Анимация появления
    setTimeout(() => {
        notification.classList.add('show');
    }, 100);

    // Автоматическое скрытие через 3 секунды
    setTimeout(() => {
        hideNotification(notification);
    }, 3000);

    // Закрытие Web App через 2 секунды
    setTimeout(() => {
        if (window.Telegram?.WebApp) {
            window.Telegram.WebApp.close();
        }
    }, 2000);
}

// Показать уведомление об ошибке
function showErrorMessage() {
    const notification = document.createElement('div');
    notification.className = 'error-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-exclamation-circle"></i>
            <div class="notification-text">
                <h4>Ошибка отправки</h4>
                <p>Не удалось передать данные боту</p>
            </div>
        </div>
    `;

    document.body.appendChild(notification);
    setTimeout(() => notification.classList.add('show'), 100);
    setTimeout(() => hideNotification(notification), 3000);
}

// Скрыть уведомление
function hideNotification(notification) {
    notification.classList.add('hide');
    setTimeout(() => {
        if (notification.parentNode) {
            notification.parentNode.removeChild(notification);
        }
    }, 300);
}

// Показать/скрыть загрузку
function showLoading(show) {
    const loading = document.getElementById('loading');
    const adminsSection = document.getElementById('admins-section');

    if (show) {
        loading.style.display = 'block';
        adminsSection.style.display = 'none';
    } else {
        loading.style.display = 'none';
        adminsSection.style.display = 'block';
    }
}

// Обновление данных (для будущих API вызовов)
function updateAdminData(adminId, updates) {
    ['available', 'offline'].forEach(category => {
        const admin = adminsData[category].find(a => a.id === adminId);
        if (admin) {
            Object.assign(admin, updates);
        }
    });
}