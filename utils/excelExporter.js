const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');

class ExcelExporter {
    // Export Attendance to Excel
    static async exportAttendance(classData, students, attendanceRecords, options = {}) {
        try {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Attendance Report');
            
            // Set column widths
            worksheet.columns = [
                { header: 'Roll No', key: 'rollno', width: 12 },
                { header: 'Name', key: 'name', width: 30 },
                { header: 'Email', key: 'email', width: 30 },
                { header: 'Classes Attended', key: 'present', width: 18 },
                { header: 'Total Classes', key: 'total', width: 15 },
                { header: 'Attendance %', key: 'percentage', width: 15 },
                { header: 'Status', key: 'status', width: 12 }
            ];
            
            // Style header row
            worksheet.getRow(1).font = { bold: true, size: 12 };
            worksheet.getRow(1).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FF667EEA' }
            };
            worksheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };
            
            // Add class info at top
            worksheet.insertRow(1, ['Attendance Report']);
            worksheet.insertRow(2, [`Class: ${classData.CLASSNAME}`]);
            worksheet.insertRow(3, [`Subject: ${classData.SUBJECT}`]);
            worksheet.insertRow(4, [`Branch: ${classData.BRANCH} - ${classData.YEAR}`]);
            worksheet.insertRow(5, [`Generated: ${new Date().toLocaleDateString()}`]);
            worksheet.insertRow(6, []);
            
            // Merge cells for title
            worksheet.mergeCells('A1:G1');
            worksheet.getCell('A1').font = { bold: true, size: 16 };
            worksheet.getCell('A1').alignment = { horizontal: 'center' };
            
            // Add data rows
            students.forEach(student => {
                const records = attendanceRecords.filter(r => 
                    r.studentId.toString() === student._id.toString()
                );
                const present = records.filter(r => r.status === 'present').length;
                const total = records.length;
                const percentage = total > 0 ? ((present / total) * 100).toFixed(1) : 0;
                const status = percentage >= 75 ? 'Good' : percentage >= 60 ? 'At Risk' : 'Critical';
                
                const row = worksheet.addRow({
                    rollno: student.ROLLNO,
                    name: student.NAME,
                    email: student.EMAIL || 'N/A',
                    present,
                    total,
                    percentage: `${percentage}%`,
                    status
                });
                
                // Color code status
                const statusCell = row.getCell('status');
                if (status === 'Good') {
                    statusCell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FF28A745' }
                    };
                    statusCell.font = { color: { argb: 'FFFFFFFF' } };
                } else if (status === 'At Risk') {
                    statusCell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFFFC107' }
                    };
                } else {
                    statusCell.fill = {
                        type: 'pattern',
                        pattern: 'solid',
                        fgColor: { argb: 'FFDC3545' }
                    };
                    statusCell.font = { color: { argb: 'FFFFFFFF' } };
                }
            });
            
            // Add borders to all cells
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber > 6) {
                    row.eachCell((cell) => {
                        cell.border = {
                            top: { style: 'thin' },
                            left: { style: 'thin' },
                            bottom: { style: 'thin' },
                            right: { style: 'thin' }
                        };
                    });
                }
            });
            
            // Save file
            const filename = `attendance-${classData._id}-${Date.now()}.xlsx`;
            const filepath = path.join(__dirname, '../temp', filename);
            
            // Ensure temp directory exists
            if (!fs.existsSync(path.join(__dirname, '../temp'))) {
                fs.mkdirSync(path.join(__dirname, '../temp'), { recursive: true });
            }
            
            await workbook.xlsx.writeFile(filepath);
            
            return filepath;
            
        } catch (error) {
            throw new Error(`Excel export failed: ${error.message}`);
        }
    }
    
    // Import Students from Excel
    static async importStudents(filepath) {
        try {
            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.readFile(filepath);
            
            const worksheet = workbook.getWorksheet(1);
            const students = [];
            
            // Skip header row
            worksheet.eachRow((row, rowNumber) => {
                if (rowNumber > 1) {
                    const student = {
                        NAME: row.getCell(1).value,
                        ROLLNO: row.getCell(2).value,
                        EMAIL: row.getCell(3).value || null,
                        PHONE: row.getCell(4).value || null
                    };
                    
                    if (student.NAME && student.ROLLNO) {
                        students.push(student);
                    }
                }
            });
            
            return students;
            
        } catch (error) {
            throw new Error(`Excel import failed: ${error.message}`);
        }
    }
    
    // Export Defaulters List
    static async exportDefaulters(students, threshold) {
        try {
            const workbook = new ExcelJS.Workbook();
            const worksheet = workbook.addWorksheet('Defaulters List');
            
            worksheet.columns = [
                { header: 'Roll No', key: 'rollno', width: 12 },
                { header: 'Name', key: 'name', width: 30 },
                { header: 'Class', key: 'class', width: 25 },
                { header: 'Attendance %', key: 'percentage', width: 15 },
                { header: 'Classes Attended', key: 'attended', width: 18 },
                { header: 'Total Classes', key: 'total', width: 15 }
            ];
            
            // Style header
            worksheet.getRow(1).font = { bold: true };
            worksheet.getRow(1).fill = {
                type: 'pattern',
                pattern: 'solid',
                fgColor: { argb: 'FFDC3545' }
            };
            worksheet.getRow(1).font = { color: { argb: 'FFFFFFFF' }, bold: true };
            
            // Add data
            students.forEach(student => {
                worksheet.addRow({
                    rollno: student.ROLLNO,
                    name: student.NAME,
                    class: student.classId.CLASSNAME,
                    percentage: `${Math.round(student.STATS.attendancePercentage)}%`,
                    attended: student.STATS.classesAttended,
                    total: student.STATS.totalClasses
                });
            });
            
            // Save file
            const filename = `defaulters-${Date.now()}.xlsx`;
            const filepath = path.join(__dirname, '../temp', filename);
            
            await workbook.xlsx.writeFile(filepath);
            
            return filepath;
            
        } catch (error) {
            throw new Error(`Excel export failed: ${error.message}`);
        }
    }
}

module.exports = ExcelExporter;
