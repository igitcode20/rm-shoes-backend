const Pedido = require('../models/Pedido');
const Producto = require('../models/Producto');
const ExcelJS = require('exceljs');
const PDFDocument = require('pdfkit');

// Reporte Excel: ventas
exports.exportarExcel = async (req, res) => {
  try {
    const { desde, hasta } = req.query;
    const filtro = { estado: { $in: ['pagado_whatsapp', 'enviado', 'entregado'] } };
    if (desde || hasta) {
      filtro.createdAt = {};
      if (desde) filtro.createdAt.$gte = new Date(desde);
      if (hasta) filtro.createdAt.$lte = new Date(hasta);
    }

    const pedidos = await Pedido.find(filtro)
      .populate('cliente', 'nombre apellido correo')
      .populate('vendedor', 'nombre apellido');

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Ventas RM Shoes');

    ws.columns = [
      { header: 'Fecha', key: 'fecha', width: 20 },
      { header: 'Cliente', key: 'cliente', width: 30 },
      { header: 'Vendedor', key: 'vendedor', width: 25 },
      { header: 'Items', key: 'items', width: 10 },
      { header: 'Total C$', key: 'total', width: 15 },
      { header: 'Estado', key: 'estado', width: 18 }
    ];

    pedidos.forEach((p) => {
      ws.addRow({
        fecha: p.createdAt.toLocaleString('es-NI'),
        cliente: p.cliente ? `${p.cliente.nombre} ${p.cliente.apellido}` : 'N/A',
        vendedor: p.vendedor ? `${p.vendedor.nombre} ${p.vendedor.apellido}` : 'Online',
        items: p.items.reduce((s, i) => s + i.cantidad, 0),
        total: p.total,
        estado: p.estado
      });
    });

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=ventas-${Date.now()}.xlsx`);
    await wb.xlsx.write(res);
    res.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Reporte PDF
exports.exportarPDF = async (req, res) => {
  try {
    const pedidos = await Pedido.find({ estado: { $in: ['pagado_whatsapp', 'enviado', 'entregado'] } })
      .populate('cliente', 'nombre apellido')
      .limit(200);

    const doc = new PDFDocument({ margin: 40 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=reporte-${Date.now()}.pdf`);
    doc.pipe(res);

    doc.fontSize(20).text('RM Shoes - Reporte de Ventas', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Fecha de generación: ${new Date().toLocaleString('es-NI')}`, { align: 'right' });
    doc.moveDown();

    let total = 0;
    pedidos.forEach((p) => {
      total += p.total;
      doc.fontSize(10).text(
        `${p._id} | ${p.cliente ? p.cliente.nombre : 'N/A'} | C$${p.total} | ${p.estado} | ${p.createdAt.toLocaleDateString()}`
      );
    });

    doc.moveDown();
    doc.fontSize(14).text(`TOTAL: C$${total}`, { align: 'right' });
    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Dashboard en tiempo real (métricas)
exports.dashboardMetricas = async (req, res) => {
  try {
    const inicioMes = new Date();
    inicioMes.setDate(1);
    inicioMes.setHours(0, 0, 0, 0);

    const pedidosMes = await Pedido.find({
      createdAt: { $gte: inicioMes },
      estado: { $in: ['pagado_whatsapp', 'enviado', 'entregado'] }
    }).populate('items.producto', 'nombre categoria');

    const ingresos = pedidosMes.reduce((s, p) => s + p.total, 0);

    // Productos más vendidos
    const ventasPorProducto = {};
    pedidosMes.forEach((p) => {
      p.items.forEach((i) => {
        const key = i.producto?._id?.toString() || i.nombre;
        if (!ventasPorProducto[key]) {
          ventasPorProducto[key] = { nombre: i.nombre, cantidad: 0, ingresos: 0 };
        }
        ventasPorProducto[key].cantidad += i.cantidad;
        ventasPorProducto[key].ingresos += i.precioUnitario * i.cantidad;
      });
    });

    const topProductos = Object.values(ventasPorProducto)
      .sort((a, b) => b.cantidad - a.cantidad)
      .slice(0, 5);

    const productosEstancados = await Producto.find({
      activo: true,
      _id: { $nin: Object.keys(ventasPorProducto) }
    }).limit(5).select('nombre categoria precio');

    res.json({
      ingresosMes: ingresos,
      pedidosMes: pedidosMes.length,
      topProductos,
      productosEstancados,
      clientesRegistrados: await require('../models/Usuario').countDocuments({ rol: 'cliente' })
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};