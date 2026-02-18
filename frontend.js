
        // Global variables
        const API_BASE_URL = 'http://localhost/asset/api';
        let assets = [];
        let usedAssets = [];
        let assetCounter = JSON.parse(sessionStorage.getItem('assetCounter')) || { LPT: 0, APD: 0, VHC: 0, EQP: 0, FRN: 0, SFT: 0 };
        let users = [];
        let displayedAssets = null;   // null = show all assets (filter off)
        let displayedUsedAssets = null;
        let displayedUsers = null;
        
        // Login functionality
        document.getElementById('loginForm').addEventListener('submit', function(e) {
            e.preventDefault();
            const username = document.getElementById('username').value;
            const password = document.getElementById('password').value;
            
            fetch(`${API_BASE_URL}/login.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            }).then(r => {
                if (!r.ok) {
                    throw new Error(`HTTP ${r.status}: ${r.statusText}`);
                }
                return r.json();
            }).then(res => {
                if (res && res.user) {
                document.getElementById('loginPage').style.display = 'none';
                document.getElementById('dashboard').style.display = 'block';
                updateCurrentTime();
                    loadAssets();
            } else {
                    alert(res.error || 'Login gagal');
            }
            }).catch(err => {
                console.error('Login error:', err);
                alert('Server error: ' + err.message);
            });
        });

        // Navigation
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                const page = this.getAttribute('data-page');
                showPage(page);
                
                // Update active nav
                document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
                this.classList.add('active');

                // Close sidebar on mobile after navigation
                closeSidebar();
            });
        });

        function toggleSidebar() {
            const sidebar = document.querySelector('.sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            if (sidebar && overlay) {
                sidebar.classList.toggle('active');
                overlay.classList.toggle('active');
                document.body.style.overflow = sidebar.classList.contains('active') ? 'hidden' : '';
            }
        }

        function closeSidebar() {
            const sidebar = document.querySelector('.sidebar');
            const overlay = document.getElementById('sidebarOverlay');
            if (sidebar && overlay) {
                sidebar.classList.remove('active');
                overlay.classList.remove('active');
                document.body.style.overflow = '';
            }
        }

        function showPage(pageName) {
            // Hide all pages
            document.querySelectorAll('.page-content').forEach(page => {
                page.classList.add('hidden');
            });
            
            // Show selected page
            document.getElementById(pageName + 'Content').classList.remove('hidden');
            
            // Update title
            const titles = {
                'dashboard': 'Dashboard',
                'assets': 'Asset Management',
                'departments': 'Departments',
                'users': 'User Management',
                'used': 'Used Assets'
            };
            const pageTitleEl = document.getElementById('pageTitle');
            if (pageTitleEl) {
                pageTitleEl.textContent = titles[pageName];
            }
            
            if (pageName === 'assets') {
                displayAssets();
            } else if (pageName === 'users') {
                loadUsers();
            } else if (pageName === 'departments') {
                loadDepartments();
            } else if (pageName === 'used') {
                loadUsedAssets();
            }
        }

        // Asset Management
        function generateAssetCode() {
            const category = document.getElementById('assetCategory').value;
            if (category) {
                assetCounter[category]++;
                const code = category + '-' + String(assetCounter[category]).padStart(4, '0');
                document.getElementById('assetCode').value = code;
            }
        }

        function openAddAssetModal() {
            document.getElementById('addAssetModal').style.display = 'block';
            // Set default date to today
            document.getElementById('purchaseDate').value = new Date().toISOString().split('T')[0];
        }

        function closeAddAssetModal() {
            document.getElementById('addAssetModal').style.display = 'none';
            document.getElementById('addAssetForm').reset();
        }

        document.getElementById('addAssetForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const asset = {
                code: document.getElementById('assetCode').value,
                name: document.getElementById('assetName').value,
                category: document.getElementById('assetCategory').value,
                description: document.getElementById('assetDescription').value,
                price: document.getElementById('assetPrice').value,
                quantity: document.getElementById('assetQuantity').value,
                department: document.getElementById('assetDepartment').value,
                status: document.getElementById('assetStatus').value,
                purchaseDate: document.getElementById('purchaseDate').value,
                assignedTo: document.getElementById('assignedTo').value
            };
            
            fetch(`${API_BASE_URL}/assets.php`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(asset)
            }).then(r => r.json()).then(() => {
            sessionStorage.setItem('assetCounter', JSON.stringify(assetCounter));
            closeAddAssetModal();
                loadAssets();
            alert('Asset berhasil ditambahkan!');
            }).catch(() => alert('Gagal menambah asset'));
        });

        function loadAssets() {
            fetch(`${API_BASE_URL}/assets.php`).then(r => r.json()).then(res => {
                assets = res.data || [];
                updateStats();
                showRecentAssets();
                displayAssets();
                // Also load used assets to calculate available quantities
                loadUsedAssets();
            });
        }

        function displayAssets() {
            const listToShow = (displayedAssets !== null && displayedAssets !== undefined) ? displayedAssets : assets;
            const tableBody = document.getElementById('assetsTable');
            if (listToShow.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="10" style="text-align: center; color: #666;">Belum ada aset yang terdaftar</td></tr>';
            } else {
                tableBody.innerHTML = listToShow.map(asset => {
                    // Calculate used quantity for this asset
                    const usedQty = usedAssets.filter(u => u.asset_id === asset.id)
                        .reduce((sum, u) => sum + (parseInt(u.used_quantity) || 0), 0);
                    const availableQty = (parseInt(asset.quantity) || 1) - usedQty;
                    
                    return `
                    <tr>
                        <td>${asset.id}</td>
                        <td><strong>${asset.code}</strong></td>
                        <td>${asset.name}</td>
                        <td>${asset.category}</td>
                        <td>${asset.department}</td>
                        <td><span class="status-badge status-${asset.status.toLowerCase().replace(' ', '')}">${asset.status}</span></td>
                        <td>${asset.purchase_date || '-'}</td>
                        <td>${formatCurrency(asset.price)}</td>
                        <td>
                            <strong>${availableQty}</strong> / ${asset.quantity || 1}
                            ${usedQty > 0 ? `<br><small style="color: #ff9800;">(${usedQty} digunakan)</small>` : ''}
                        </td>
                        <td>
                            <button class="btn btn-info" onclick="viewAsset(${asset.id})" style="padding: 4px 8px; font-size: 12px;">View</button>
                            <button class="btn" onclick="editAsset(${asset.id})" style="padding: 4px 8px; font-size: 12px; background: #ffc107; color: black;">Edit</button>
                            <button class="btn" onclick="deleteAsset(${asset.id})" style="padding: 4px 8px; font-size: 12px; background: #dc3545; color: white;">Delete</button>
                        </td>
                    </tr>
                `;
                }).join('');
            }
            
            const paginationEl = document.getElementById('assetsPagination');
            if (paginationEl) {
                paginationEl.textContent = `Showing 1 to ${listToShow.length} of ${listToShow.length} entries`;
            }
        }

        function applyAssetDateFilter() {
            const dateFrom = document.getElementById('assetDateFrom').value;
            const dateTo = document.getElementById('assetDateTo').value;
            if (!dateFrom && !dateTo) {
                resetAssetDateFilter();
                return;
            }
            let url = `${API_BASE_URL}/assets.php?`;
            const params = new URLSearchParams();
            if (dateFrom) params.set('date_from', dateFrom);
            if (dateTo) params.set('date_to', dateTo);
            url += params.toString();
            fetch(url).then(r => r.json()).then(res => {
                displayedAssets = res.data || [];
                displayAssets();
            }).catch(() => alert('Gagal memuat filter'));
        }

        function resetAssetDateFilter() {
            displayedAssets = null;
            document.getElementById('assetDateFrom').value = '';
            document.getElementById('assetDateTo').value = '';
            displayAssets();
        }

        function searchAssets() {
            const listToShow = (displayedAssets !== null && displayedAssets !== undefined) ? displayedAssets : assets;
            const searchTerm = document.getElementById('assetSearch').value.toLowerCase();
            const filteredAssets = listToShow.filter(asset => 
                asset.name.toLowerCase().includes(searchTerm) ||
                asset.code.toLowerCase().includes(searchTerm) ||
                asset.category.toLowerCase().includes(searchTerm) ||
                asset.department.toLowerCase().includes(searchTerm)
            );
            
            const tableBody = document.getElementById('assetsTable');
            if (filteredAssets.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="10" style="text-align: center; color: #666;">Tidak ada hasil yang ditemukan</td></tr>';
            } else {
                tableBody.innerHTML = filteredAssets.map(asset => {
                    // Calculate used quantity for this asset
                    const usedQty = usedAssets.filter(u => u.asset_id === asset.id)
                        .reduce((sum, u) => sum + (parseInt(u.used_quantity) || 0), 0);
                    const availableQty = (parseInt(asset.quantity) || 1) - usedQty;
                    
                    return `
                    <tr>
                        <td>${asset.id}</td>
                        <td><strong>${asset.code}</strong></td>
                        <td>${asset.name}</td>
                        <td>${asset.category}</td>
                        <td>${asset.department}</td>
                        <td><span class="status-badge status-${asset.status.toLowerCase().replace(' ', '')}">${asset.status}</span></td>
                        <td>${asset.purchase_date || '-'}</td>
                        <td>${formatCurrency(asset.price)}</td>
                        <td>
                            <strong>${availableQty}</strong> / ${asset.quantity || 1}
                            ${usedQty > 0 ? `<br><small style="color: #ff9800;">(${usedQty} digunakan)</small>` : ''}
                        </td>
                        <td>
                            <button class="btn btn-info" onclick="viewAsset(${asset.id})" style="padding: 4px 8px; font-size: 12px;">View</button>
                            <button class="btn" onclick="editAsset(${asset.id})" style="padding: 4px 8px; font-size: 12px; background: #ffc107; color: black;">Edit</button>
                            <button class="btn" onclick="deleteAsset(${asset.id})" style="padding: 4px 8px; font-size: 12px; background: #dc3545; color: white;">Delete</button>
                        </td>
                    </tr>
                `;
                }).join('');
            }
        }

        function formatCurrency(amount) {
            if (!amount || amount === '' || amount === 0) return '-';
            return 'Rp ' + new Intl.NumberFormat('id-ID').format(amount);
        }

        function viewAsset(id) {
            const asset = assets.find(a => a.id === id);
            if (asset) {
                alert(`Asset Details:\n\nCode: ${asset.code}\nName: ${asset.name}\nCategory: ${asset.category}\nDepartment: ${asset.department}\nStatus: ${asset.status}\nDescription: ${asset.description || 'N/A'}\nPrice: ${formatCurrency(asset.price)}\nQuantity: ${asset.quantity || 1}\nPurchase Date: ${asset.purchase_date || 'N/A'}\nAssigned To: ${asset.assigned_to || 'N/A'}`);
            }
        }

        function editAsset(id) {
            const asset = assets.find(a => a.id === id);
            if (asset) {
                // Fill form with asset data
                document.getElementById('assetCategory').value = asset.category;
                document.getElementById('assetCode').value = asset.code;
                document.getElementById('assetName').value = asset.name;
                document.getElementById('assetPrice').value = asset.price;
                document.getElementById('assetQuantity').value = asset.quantity || 1;
                document.getElementById('assetDescription').value = asset.description;
                document.getElementById('assetDepartment').value = asset.department;
                document.getElementById('assetStatus').value = asset.status;
                document.getElementById('purchaseDate').value = asset.purchase_date;
                document.getElementById('assignedTo').value = asset.assignedTo;
                
                // Change modal title and form action
                const modalTitleEl = document.querySelector('#addAssetModal .modal-header h3');
                if (modalTitleEl) {
                    modalTitleEl.textContent = 'Edit Asset';
                }
                document.getElementById('addAssetForm').onsubmit = function(e) {
                    e.preventDefault();
                    updateAsset(id);
                };
                
                openAddAssetModal();
            }
        }

        function updateAsset(id) {
            const payload = {
                code: document.getElementById('assetCode').value,
                name: document.getElementById('assetName').value,
                category: document.getElementById('assetCategory').value,
                description: document.getElementById('assetDescription').value,
                price: document.getElementById('assetPrice').value,
                quantity: document.getElementById('assetQuantity').value,
                department: document.getElementById('assetDepartment').value,
                status: document.getElementById('assetStatus').value,
                purchaseDate: document.getElementById('purchaseDate').value,
                assignedTo: document.getElementById('assignedTo').value
            };
            fetch(`${API_BASE_URL}/assets.php?id=${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            }).then(r => r.json()).then(() => {
                    closeAddAssetModal();
                loadAssets();
                alert('Asset berhasil diupdate!');
            }).catch(() => alert('Gagal update asset'));
        }

        function deleteAsset(id) {
            if (confirm('Apakah Anda yakin ingin menghapus asset ini?')) {
                fetch(`${API_BASE_URL}/assets.php?id=${id}`, { method: 'DELETE' })
                    .then(r => r.json())
                    .then(() => { loadAssets(); alert('Asset berhasil dihapus!'); })
                    .catch(() => alert('Gagal menghapus asset'));
            }
        }

        function exportToExcel() {
            if (assets.length === 0) {
                alert('Tidak ada data untuk di-export!');
                return;
            }
            
            // Create properly formatted CSV content with semicolon delimiter for Excel locales
            let csvContent = "ID;Asset Code;Asset Name;Category;Department;Status;Purchase Date;Price (Rp);Assigned To;Description\r\n";
            
            assets.forEach(asset => {
                const row = [
                    asset.id || '',
                    asset.code || '',
                    asset.name || '',
                    asset.category || '',
                    asset.department || '',
                    asset.status || '',
                    asset.purchase_date || asset.purchaseDate || '',
                    asset.price || '',
                    asset.assigned_to || asset.assignedTo || '',
                    (asset.description || '').replace(/"/g, '""')
                ];
                
                // Wrap each field in quotes and join with semicolons for Excel
                csvContent += row.map(field => `"${field}"`).join(';') + '\r\n';
            });
            
            const BOM = '\uFEFF';
            const blob = new Blob([BOM + csvContent], { 
                type: 'text/csv;charset=utf-8;' 
            });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `assets_report_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }

        // Used Assets Management
        function loadUsedAssets() {
            fetch(`${API_BASE_URL}/used.php`).then(r => r.json()).then(res => {
                usedAssets = res.data || [];
                displayUsedAssets();
                // Reload assets to update quantity display
                if (document.getElementById('assetsTable')) {
                    displayAssets();
                }
            }).catch(err => {
                console.error('Error loading used assets:', err);
                usedAssets = [];
            });
        }

        function displayUsedAssets() {
            const listToShow = (displayedUsedAssets !== null && displayedUsedAssets !== undefined) ? displayedUsedAssets : usedAssets;
            const tableBody = document.getElementById('usedAssetsTable');
            if (!tableBody) return;
            
            if (listToShow.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="10" style="text-align: center; color: #666;">Belum ada asset yang digunakan</td></tr>';
            } else {
                tableBody.innerHTML = listToShow.map(used => {
                    const available = (parseInt(used.total_quantity) || 1) - (parseInt(used.used_quantity) || 0);
                    return `
                    <tr>
                        <td>${used.id}</td>
                        <td><strong>${used.asset_code}</strong></td>
                        <td>${used.asset_name}</td>
                        <td><strong style="color: #ff9800;">${used.used_quantity}</strong></td>
                        <td>${used.total_quantity}</td>
                        <td><strong style="color: #4caf50;">${available}</strong></td>
                        <td>${used.used_by || '-'}</td>
                        <td>${used.date_used || '-'}</td>
                        <td>${used.notes || '-'}</td>
                        <td>
                            <button class="btn" onclick="editUsedAsset(${used.id})" style="padding: 4px 8px; font-size: 12px; background: #ffc107; color: black;">Edit</button>
                            <button class="btn" onclick="deleteUsedAsset(${used.id})" style="padding: 4px 8px; font-size: 12px; background: #dc3545; color: white;">Delete</button>
                        </td>
                    </tr>
                `;
                }).join('');
            }
        }

        function applyUsedDateFilter() {
            const dateFrom = document.getElementById('usedDateFrom').value;
            const dateTo = document.getElementById('usedDateTo').value;
            if (!dateFrom && !dateTo) {
                resetUsedDateFilter();
                return;
            }
            let url = `${API_BASE_URL}/used.php?`;
            const params = new URLSearchParams();
            if (dateFrom) params.set('date_from', dateFrom);
            if (dateTo) params.set('date_to', dateTo);
            url += params.toString();
            fetch(url).then(r => r.json()).then(res => {
                displayedUsedAssets = res.data || [];
                displayUsedAssets();
            }).catch(() => alert('Gagal memuat filter'));
        }

        function resetUsedDateFilter() {
            displayedUsedAssets = null;
            document.getElementById('usedDateFrom').value = '';
            document.getElementById('usedDateTo').value = '';
            displayUsedAssets();
        }

        function searchUsedAssets() {
            const listToShow = (displayedUsedAssets !== null && displayedUsedAssets !== undefined) ? displayedUsedAssets : usedAssets;
            const searchTerm = document.getElementById('usedSearch').value.toLowerCase();
            const filteredUsed = listToShow.filter(used => 
                (used.asset_code && used.asset_code.toLowerCase().includes(searchTerm)) ||
                (used.asset_name && used.asset_name.toLowerCase().includes(searchTerm)) ||
                (used.used_by && used.used_by.toLowerCase().includes(searchTerm))
            );
            
            const tableBody = document.getElementById('usedAssetsTable');
            if (!tableBody) return;
            
            if (filteredUsed.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="10" style="text-align: center; color: #666;">Tidak ada hasil yang ditemukan</td></tr>';
            } else {
                tableBody.innerHTML = filteredUsed.map(used => {
                    const available = (parseInt(used.total_quantity) || 1) - (parseInt(used.used_quantity) || 0);
                    return `
                    <tr>
                        <td>${used.id}</td>
                        <td><strong>${used.asset_code}</strong></td>
                        <td>${used.asset_name}</td>
                        <td><strong style="color: #ff9800;">${used.used_quantity}</strong></td>
                        <td>${used.total_quantity}</td>
                        <td><strong style="color: #4caf50;">${available}</strong></td>
                        <td>${used.used_by || '-'}</td>
                        <td>${used.date_used || '-'}</td>
                        <td>${used.notes || '-'}</td>
                        <td>
                            <button class="btn" onclick="editUsedAsset(${used.id})" style="padding: 4px 8px; font-size: 12px; background: #ffc107; color: black;">Edit</button>
                            <button class="btn" onclick="deleteUsedAsset(${used.id})" style="padding: 4px 8px; font-size: 12px; background: #dc3545; color: white;">Delete</button>
                        </td>
                    </tr>
                `;
                }).join('');
            }
        }

        function openAddUsedModal() {
            document.getElementById('addUsedModal').style.display = 'block';
            document.getElementById('usedModalTitle').textContent = 'Add Used Asset';
            document.getElementById('addUsedForm').reset();
            document.getElementById('addUsedForm').dataset.mode = '';
            document.getElementById('addUsedForm').dataset.usedId = '';
            document.getElementById('usedDate').value = new Date().toISOString().split('T')[0];
            
            // Populate asset dropdown
            const assetSelect = document.getElementById('usedAssetId');
            assetSelect.innerHTML = '<option value="">Select Asset</option>';
            
            assets.forEach(asset => {
                const option = document.createElement('option');
                option.value = asset.id;
                option.textContent = `${asset.code} - ${asset.name}`;
                option.dataset.quantity = asset.quantity || 1;
                assetSelect.appendChild(option);
            });
            
            updateAvailableQuantity();
        }

        function closeAddUsedModal() {
            document.getElementById('addUsedModal').style.display = 'none';
            document.getElementById('addUsedForm').reset();
        }

        function updateAvailableQuantity() {
            const assetId = document.getElementById('usedAssetId').value;
            const quantityInput = document.getElementById('usedQuantity');
            const infoEl = document.getElementById('availableQtyInfo');
            const form = document.getElementById('addUsedForm');
            const editingId = form.dataset.usedId;
            
            if (!assetId) {
                infoEl.textContent = '';
                quantityInput.max = '';
                return;
            }
            
            const asset = assets.find(a => a.id == assetId);
            if (!asset) {
                infoEl.textContent = '';
                return;
            }
            
            // Calculate currently used quantity (exclude current record if editing)
            const currentlyUsed = usedAssets
                .filter(u => u.asset_id == assetId && (!editingId || u.id != editingId))
                .reduce((sum, u) => sum + (parseInt(u.used_quantity) || 0), 0);
            
            const totalQty = parseInt(asset.quantity) || 1;
            const available = totalQty - currentlyUsed;
            
            infoEl.textContent = `Tersedia: ${available} dari ${totalQty}`;
            quantityInput.max = available;
            
            // Only auto-adjust value if not editing or if current value exceeds available
            const currentValue = parseInt(quantityInput.value) || 1;
            if (!editingId || currentValue > available) {
                quantityInput.value = Math.min(currentValue, available);
            }
            
            if (available <= 0) {
                infoEl.style.color = '#dc3545';
                infoEl.textContent += ' (Tidak tersedia)';
                quantityInput.disabled = true;
            } else {
                infoEl.style.color = '#666';
                quantityInput.disabled = false;
            }
        }

        function validateUsedQuantity() {
            const quantityInput = document.getElementById('usedQuantity');
            const max = parseInt(quantityInput.max) || 0;
            const value = parseInt(quantityInput.value) || 0;
            
            if (value > max) {
                quantityInput.value = max;
                alert(`Maksimal quantity yang bisa digunakan adalah ${max}`);
            }
        }

        document.getElementById('addUsedForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const mode = this.dataset.mode;
            const usedId = this.dataset.usedId;
            
            const payload = {
                asset_id: parseInt(document.getElementById('usedAssetId').value),
                used_quantity: parseInt(document.getElementById('usedQuantity').value),
                used_by: document.getElementById('usedBy').value,
                notes: document.getElementById('usedNotes').value,
                date_used: document.getElementById('usedDate').value
            };
            
            if (mode === 'edit' && usedId) {
                // Update existing used asset
                fetch(`${API_BASE_URL}/used.php?id=${usedId}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).then(r => r.json()).then(res => {
                    if (res.error) {
                        alert('Error: ' + res.error);
                        return;
                    }
                    closeAddUsedModal();
                    loadUsedAssets();
                    loadAssets(); // Reload to update quantity display
                    alert('Used asset berhasil diupdate!');
                }).catch(err => {
                    console.error(err);
                    alert('Gagal update used asset');
                });
            } else {
                // Create new used asset
                fetch(`${API_BASE_URL}/used.php`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).then(r => r.json()).then(res => {
                    if (res.error) {
                        alert('Error: ' + res.error);
                        return;
                    }
                    closeAddUsedModal();
                    loadUsedAssets();
                    loadAssets(); // Reload to update quantity display
                    alert('Used asset berhasil ditambahkan!');
                }).catch(err => {
                    console.error(err);
                    alert('Gagal menambah used asset');
                });
            }
        });

        function editUsedAsset(id) {
            const used = usedAssets.find(u => u.id === id);
            if (!used) return;
            
            document.getElementById('usedModalTitle').textContent = 'Edit Used Asset';
            document.getElementById('usedAssetId').value = used.asset_id;
            document.getElementById('usedQuantity').value = used.used_quantity;
            document.getElementById('usedBy').value = used.used_by || '';
            document.getElementById('usedNotes').value = used.notes || '';
            document.getElementById('usedDate').value = used.date_used || new Date().toISOString().split('T')[0];
            
            const form = document.getElementById('addUsedForm');
            form.dataset.mode = 'edit';
            form.dataset.usedId = String(id);
            
            // Populate asset dropdown
            const assetSelect = document.getElementById('usedAssetId');
            assetSelect.innerHTML = '<option value="">Select Asset</option>';
            
            assets.forEach(asset => {
                const option = document.createElement('option');
                option.value = asset.id;
                option.textContent = `${asset.code} - ${asset.name}`;
                option.dataset.quantity = asset.quantity || 1;
                if (asset.id == used.asset_id) {
                    option.selected = true;
                }
                assetSelect.appendChild(option);
            });
            
            updateAvailableQuantity();
            document.getElementById('addUsedModal').style.display = 'block';
        }

        function deleteUsedAsset(id) {
            if (!confirm('Apakah Anda yakin ingin menghapus record penggunaan asset ini? Quantity akan dikembalikan.')) {
                return;
            }
            
            fetch(`${API_BASE_URL}/used.php?id=${id}`, {
                method: 'DELETE'
            }).then(r => r.json()).then(res => {
                if (res.error) {
                    alert('Error: ' + res.error);
                    return;
                }
                loadUsedAssets();
                loadAssets(); // Reload to update quantity display
                alert('Used asset berhasil dihapus! Quantity telah dikembalikan.');
            }).catch(err => {
                console.error(err);
                alert('Gagal menghapus used asset');
            });
        }

        function updateStats() {
            const totalAssetsEl = document.getElementById('totalAssets');
            const totalDepartmentsEl = document.getElementById('totalDepartments');
            const totalUsersEl = document.getElementById('totalUsers');
            
            if (totalAssetsEl) totalAssetsEl.textContent = assets.length;
            if (totalDepartmentsEl) totalDepartmentsEl.textContent = '6';
            if (totalUsersEl) totalUsersEl.textContent = '1';
        }

        function showRecentAssets() {
            const recentAssets = assets.slice(0, 5); // latest already sorted desc
            const tableBody = document.getElementById('recentAssetsTable');
            
            if (!tableBody) return;
            
            if (recentAssets.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #666;">Belum ada aset yang terdaftar</td></tr>';
            } else {
                tableBody.innerHTML = recentAssets.map(asset => `
                    <tr>
                        <td><strong>${asset.code}</strong></td>
                        <td>${asset.name}</td>
                        <td>${asset.department}</td>
                        <td><span class="status-badge status-${asset.status.toLowerCase().replace(' ', '')}">${asset.status}</span></td>
                        <td>${asset.purchase_date || '-'}</td>
                    </tr>
                `).join('');
            }
        }

        function updateReportStats() {
            const available = assets.filter(a => a.status === 'Available').length;
            const assigned = assets.filter(a => a.status === 'Assigned').length;
            const maintenance = assets.filter(a => a.status === 'Maintenance').length;
            
            const availableEl = document.getElementById('availableAssets');
            const assignedEl = document.getElementById('assignedAssets');
            const maintenanceEl = document.getElementById('maintenanceAssets');
            
            if (availableEl) availableEl.textContent = available;
            if (assignedEl) assignedEl.textContent = assigned;
            if (maintenanceEl) maintenanceEl.textContent = maintenance;
        }

        function generateReport() {
            const report = {
                totalAssets: assets.length,
                byDepartment: {},
                byCategory: {},
                byStatus: {}
            };
            
            assets.forEach(asset => {
                // By department
                report.byDepartment[asset.department] = (report.byDepartment[asset.department] || 0) + 1;
                
                // By category
                report.byCategory[asset.category] = (report.byCategory[asset.category] || 0) + 1;
                
                // By status
                report.byStatus[asset.status] = (report.byStatus[asset.status] || 0) + 1;
            });
            
            let reportText = `ASSET MANAGEMENT REPORT\nGenerated: ${new Date().toLocaleDateString()}\n\n`;
            reportText += `Total Assets: ${report.totalAssets}\n\n`;
            
            reportText += `Assets by Department:\n`;
            Object.entries(report.byDepartment).forEach(([dept, count]) => {
                reportText += `- ${dept}: ${count}\n`;
            });
            
            reportText += `\nAssets by Category:\n`;
            Object.entries(report.byCategory).forEach(([cat, count]) => {
                reportText += `- ${cat}: ${count}\n`;
            });
            
            reportText += `\nAssets by Status:\n`;
            Object.entries(report.byStatus).forEach(([status, count]) => {
                reportText += `- ${status}: ${count}\n`;
            });
            
            alert(reportText);
        }

        function updateCurrentTime() {
            const currentTimeEl = document.getElementById('currentTime');
            if (currentTimeEl) {
                const now = new Date();
                currentTimeEl.textContent = now.toLocaleString();
                setInterval(() => {
                    const now = new Date();
                    currentTimeEl.textContent = now.toLocaleString();
                }, 60000); // Update every minute
            }
        }

        function logout() {
            if (confirm('Apakah Anda yakin ingin logout?')) {
                document.getElementById('dashboard').style.display = 'none';
                document.getElementById('loginPage').style.display = 'flex';
                document.getElementById('username').value = '';
                document.getElementById('password').value = '';
            }
        }

        // Close modal when clicking outside
        window.addEventListener('click', function(event) {
            const addAssetModal = document.getElementById('addAssetModal');
            const addUsedModal = document.getElementById('addUsedModal');
            const addUserModal = document.getElementById('addUserModal');
            
            if (event.target == addAssetModal) {
                closeAddAssetModal();
            }
            if (event.target == addUsedModal) {
                closeAddUsedModal();
            }
            if (event.target == addUserModal) {
                closeAddUserModal();
            }
        });


        // Initialize on page load
        window.onload = function() {
            loadAssets();
            // Load used assets after a short delay to ensure assets are loaded first
            setTimeout(() => {
                loadUsedAssets();
            }, 500);
        };

        // Users Module
        function displayUsersTable() {
            const listToShow = (displayedUsers !== null && displayedUsers !== undefined) ? displayedUsers : users;
            const tbody = document.getElementById('usersTable');
            if (!tbody) return;
            if (listToShow.length === 0) {
                tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:#666;">No users</td></tr>';
                return;
            }
            tbody.innerHTML = listToShow.map(u => `
                <tr>
                    <td>${u.id}</td>
                    <td>${u.username}</td>
                    <td>${u.role || '-'}</td>
                    <td>${u.department || '-'}</td>
                    <td>${u.created_at || '-'}</td>
                    <td>
                        <button class="btn btn-info" style="padding:4px 8px; font-size:12px;" onclick="editUser(${u.id})">Edit</button>
                        <button class="btn" style="padding:4px 8px; font-size:12px; background:#dc3545; color:#fff;" onclick="deleteUser(${u.id})">Delete</button>
                    </td>
                </tr>
            `).join('');
        }

        function loadUsers() {
            fetch(`${API_BASE_URL}/users.php`).then(r => r.json()).then(res => {
                users = res.data || [];
                displayedUsers = null;
                displayUsersTable();
            });
        }

        function applyUserDateFilter() {
            const dateFrom = document.getElementById('userDateFrom').value;
            const dateTo = document.getElementById('userDateTo').value;
            if (!dateFrom && !dateTo) {
                resetUserDateFilter();
                return;
            }
            let url = `${API_BASE_URL}/users.php?`;
            const params = new URLSearchParams();
            if (dateFrom) params.set('date_from', dateFrom);
            if (dateTo) params.set('date_to', dateTo);
            url += params.toString();
            fetch(url).then(r => r.json()).then(res => {
                displayedUsers = res.data || [];
                displayUsersTable();
            }).catch(() => alert('Gagal memuat filter'));
        }

        function resetUserDateFilter() {
            displayedUsers = null;
            document.getElementById('userDateFrom').value = '';
            document.getElementById('userDateTo').value = '';
            displayUsersTable();
        }

        function openAddUserModal() {
            document.getElementById('addUserModal').style.display = 'block';
        }
        function closeAddUserModal() {
            document.getElementById('addUserModal').style.display = 'none';
            document.getElementById('addUserForm').reset();
        }

        document.getElementById('addUserForm').addEventListener('submit', function(e) {
            e.preventDefault();
            if (this.dataset.mode === 'edit') {
                const id = this.dataset.userId;
                const payload = {
                    username: document.getElementById('userUsername').value,
                    password: document.getElementById('userPassword').value,
                    role: document.getElementById('userRole').value,
                    department: document.getElementById('userDepartment').value
                };
                fetch(`${API_BASE_URL}/users.php?id=${id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).then(r => r.json()).then(res => {
                    if (res.error) return alert(res.error);
                    closeAddUserModal();
                    this.dataset.mode = '';
                    this.dataset.userId = '';
                    const userModalTitleEl = document.getElementById('userModalTitle');
                    if (userModalTitleEl) {
                        userModalTitleEl.textContent = 'Add User';
                    }
                    alert('User berhasil diupdate!');
                    loadUsers();
                }).catch(() => alert('Gagal update user'));
            } else {
                const payload = {
                    username: document.getElementById('userUsername').value,
                    password: document.getElementById('userPassword').value,
                    role: document.getElementById('userRole').value,
                    department: document.getElementById('userDepartment').value
                };
                fetch(`${API_BASE_URL}/users.php`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                }).then(r => r.json()).then(res => {
                    if (res.error) return alert(res.error);
                    closeAddUserModal();
                    loadUsers();
                    alert('User berhasil ditambahkan!');
                }).catch(() => alert('Gagal menambah user'));
            }
        });

        function editUser(id) {
            const u = users.find(x => x.id === id);
            if (!u) return;
            const userModalTitleEl = document.getElementById('userModalTitle');
            if (userModalTitleEl) {
                userModalTitleEl.textContent = 'Edit User';
            }
            document.getElementById('userUsername').value = u.username;
            document.getElementById('userPassword').value = '';
            document.getElementById('userRole').value = u.role || 'User';
            document.getElementById('userDepartment').value = u.department || '';
            const form = document.getElementById('addUserForm');
            form.dataset.mode = 'edit';
            form.dataset.userId = String(id);
            openAddUserModal();
        }

        function deleteUser(id) {
            if (!confirm('Hapus user ini?')) return;
            fetch(`${API_BASE_URL}/users.php?id=${id}`, { method: 'DELETE' })
                .then(r => r.json())
                .then(() => { loadUsers(); alert('User dihapus'); })
                .catch(() => alert('Gagal menghapus user'));
        }

        // Departments Module
        function loadDepartments() {
            // Get unique departments from assets
            const departments = [...new Set(assets.map(asset => asset.department))].filter(dept => dept);
            
            const departmentsGrid = document.getElementById('departmentsGrid');
            if (!departmentsGrid) return;
            
            if (departments.length === 0) {
                departmentsGrid.innerHTML = '<p style="text-align: center; color: #666;">No departments found</p>';
                return;
            }
            
            // Department icons mapping
            const departmentIcons = {
                'HRD': '👥',
                'IT': '💻',
                'Operations': '⚙️',
                'Finance': '💰',
                'Procurement': '🛒',
                'Business Development': '📈'
            };
            
            departmentsGrid.innerHTML = departments.map(dept => {
                const assetCount = assets.filter(asset => asset.department === dept).length;
                const icon = departmentIcons[dept] || '🏢';
                
                return `
                    <div class="stat-card" style="cursor: pointer;" onclick="showDepartmentAssets('${dept}')">
                        <div class="stat-number">${icon}</div>
                        <div class="stat-label">${dept}</div>
                        <div style="font-size: 12px; color: #666; margin-top: 5px;">${assetCount} assets</div>
                    </div>
                `;
            }).join('');
        }
        
        function showDepartmentAssets(department) {
            // Hide departments grid and show assets section
            document.querySelector('#departmentsContent .content-section:first-child').style.display = 'none';
            document.getElementById('departmentAssetsSection').style.display = 'block';
            
            // Update title
            const departmentAssetsTitleEl = document.getElementById('departmentAssetsTitle');
            if (departmentAssetsTitleEl) {
                departmentAssetsTitleEl.textContent = `${department} Assets`;
            }
            
            // Filter assets by department
            const departmentAssets = assets.filter(asset => asset.department === department);
            
            const tableBody = document.getElementById('departmentAssetsTable');
            if (!tableBody) return;
            
            if (departmentAssets.length === 0) {
                tableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; color: #666;">No assets found in this department</td></tr>';
                return;
            }
            
            tableBody.innerHTML = departmentAssets.map(asset => `
                <tr>
                    <td>${asset.id}</td>
                    <td><strong>${asset.code}</strong></td>
                    <td>${asset.name}</td>
                    <td>${asset.category}</td>
                    <td><span class="status-badge status-${asset.status.toLowerCase().replace(' ', '')}">${asset.status}</span></td>
                    <td>${asset.purchase_date || '-'}</td>
                    <td>${asset.assigned_to || '-'}</td>
                </tr>
            `).join('');
        }
        
        function showAllDepartments() {
            // Show departments grid and hide assets section
            document.querySelector('#departmentsContent .content-section:first-child').style.display = 'block';
            document.getElementById('departmentAssetsSection').style.display = 'none';
        }
        
        function exportDepartmentToExcel() {
            const departmentAssetsTitleEl = document.getElementById('departmentAssetsTitle');
            if (!departmentAssetsTitleEl) {
                alert('Department title not found!');
                return;
            }
            const departmentTitle = departmentAssetsTitleEl.textContent;
            const department = departmentTitle.replace(' Assets', '');
            
            // Get current department assets
            const departmentAssets = assets.filter(asset => asset.department === department);
            
            if (departmentAssets.length === 0) {
                alert('Tidak ada data untuk di-export!');
                return;
            }
            
            // Create properly formatted CSV content with semicolon delimiter
            let csvContent = `Department: ${department}\r\n`;
            csvContent += `Export Date: ${new Date().toLocaleDateString()}\r\n\r\n`;
            csvContent += "ID;Asset Code;Asset Name;Category;Department;Status;Purchase Date;Price (Rp);Assigned To;Description\r\n";
            
            departmentAssets.forEach(asset => {
                const row = [
                    asset.id || '',
                    asset.code || '',
                    asset.name || '',
                    asset.category || '',
                    asset.department || '',
                    asset.status || '',
                    asset.purchase_date || '',
                    asset.price || '',
                    asset.assigned_to || '',
                    (asset.description || '').replace(/"/g, '""')
                ];
                
                // Wrap each field in quotes and join with semicolons
                csvContent += row.map(field => `"${field}"`).join(';') + '\r\n';
            });
            
            // Add summary at the end
            csvContent += `\r\nSummary:\r\n`;
            csvContent += `Total Assets: ${departmentAssets.length}\r\n`;
            
            const statusCounts = {};
            departmentAssets.forEach(asset => {
                statusCounts[asset.status] = (statusCounts[asset.status] || 0) + 1;
            });
            
            Object.entries(statusCounts).forEach(([status, count]) => {
                csvContent += `${status}: ${count}\r\n`;
            });
            
            const BOM = '\uFEFF';
            const blob = new Blob([BOM + csvContent], { 
                type: 'text/csv;charset=utf-8;' 
            });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.setAttribute('href', url);
            link.setAttribute('download', `${department}_assets_${new Date().toISOString().split('T')[0]}.csv`);
            link.style.visibility = 'hidden';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }