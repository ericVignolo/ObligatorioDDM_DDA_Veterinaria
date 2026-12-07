using System;
using Microsoft.EntityFrameworkCore.Migrations;
using MySql.EntityFrameworkCore.Metadata;

#nullable disable

namespace Veterinaria.Api.Migrations
{
    /// <summary>
    /// Diego, 2026-12-07 (pendientes de Eric para la sección C):
    /// - Foto del animal y adjuntos de consulta guardados en la base (tablas aparte, LONGBLOB).
    /// - A-04: documento opcional (vacío pasa a NULL) y único por tipo y número.
    /// - D-CAT-05: Silveira atiende «Revisión de ovinos y bovinos» y Acosta «Rehabilitación equina».
    /// </summary>
    public partial class Archivos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // --- A-04: documento opcional y único ---
            migrationBuilder.DropIndex(
                name: "IX_Cuentas_TipoDocumento_NumeroDocumento",
                table: "Cuentas");

            migrationBuilder.AlterColumn<string>(
                name: "TipoDocumento",
                table: "Cuentas",
                type: "varchar(20)",
                maxLength: 20,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "varchar(20)",
                oldMaxLength: 20);

            migrationBuilder.AlterColumn<string>(
                name: "NumeroDocumento",
                table: "Cuentas",
                type: "varchar(30)",
                maxLength: 30,
                nullable: true,
                oldClrType: typeof(string),
                oldType: "varchar(30)",
                oldMaxLength: 30);

            // Vacío pasa a NULL (personal de la semilla y cuentas eliminadas). Las cuentas eliminadas
            // también sueltan el documento, por si alguna lo conservaba: así se pueden volver a registrar.
            migrationBuilder.Sql(
                "UPDATE `Cuentas` SET `TipoDocumento` = NULL, `NumeroDocumento` = NULL " +
                "WHERE `TipoDocumento` = '' OR `NumeroDocumento` = '' OR `Eliminada` = 1;");

            migrationBuilder.CreateIndex(
                name: "IX_Cuentas_TipoDocumento_NumeroDocumento",
                table: "Cuentas",
                columns: new[] { "TipoDocumento", "NumeroDocumento" },
                unique: true);

            // --- Foto del animal (una por animal) ---
            migrationBuilder.CreateTable(
                name: "FotosAnimal",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    AnimalId = table.Column<int>(type: "int", nullable: false),
                    TipoContenido = table.Column<string>(type: "varchar(30)", maxLength: 30, nullable: false),
                    Tamano = table.Column<int>(type: "int", nullable: false),
                    Contenido = table.Column<byte[]>(type: "longblob", nullable: false),
                    FechaSubida = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FotosAnimal", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FotosAnimal_Animales_AnimalId",
                        column: x => x.AnimalId,
                        principalTable: "Animales",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_FotosAnimal_AnimalId",
                table: "FotosAnimal",
                column: "AnimalId",
                unique: true);

            // --- Adjuntos de consulta (CU-CLI-05) ---
            migrationBuilder.CreateTable(
                name: "AdjuntosConsulta",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("MySQL:ValueGenerationStrategy", MySQLValueGenerationStrategy.IdentityColumn),
                    ConsultaId = table.Column<int>(type: "int", nullable: false),
                    NombreArchivo = table.Column<string>(type: "varchar(200)", maxLength: 200, nullable: false),
                    TipoContenido = table.Column<string>(type: "varchar(100)", maxLength: 100, nullable: false),
                    Tamano = table.Column<int>(type: "int", nullable: false),
                    Contenido = table.Column<byte[]>(type: "longblob", nullable: false),
                    SubidoPorId = table.Column<int>(type: "int", nullable: false),
                    FechaSubida = table.Column<DateTime>(type: "datetime(6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AdjuntosConsulta", x => x.Id);
                    table.ForeignKey(
                        name: "FK_AdjuntosConsulta_Consultas_ConsultaId",
                        column: x => x.ConsultaId,
                        principalTable: "Consultas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_AdjuntosConsulta_Cuentas_SubidoPorId",
                        column: x => x.SubidoPorId,
                        principalTable: "Cuentas",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                })
                .Annotation("MySQL:Charset", "utf8mb4");

            migrationBuilder.CreateIndex(
                name: "IX_AdjuntosConsulta_ConsultaId",
                table: "AdjuntosConsulta",
                column: "ConsultaId");

            migrationBuilder.CreateIndex(
                name: "IX_AdjuntosConsulta_SubidoPorId",
                table: "AdjuntosConsulta",
                column: "SubidoPorId");

            // --- D-CAT-05 ---
            migrationBuilder.InsertData(
                table: "ProfesionalPrestaciones",
                columns: new[] { "PrestacionId", "ProfesionalId" },
                values: new object[,]
                {
                    { 4, 2 },
                    { 5, 3 }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "ProfesionalPrestaciones",
                keyColumns: new[] { "PrestacionId", "ProfesionalId" },
                keyValues: new object[] { 4, 2 });

            migrationBuilder.DeleteData(
                table: "ProfesionalPrestaciones",
                keyColumns: new[] { "PrestacionId", "ProfesionalId" },
                keyValues: new object[] { 5, 3 });

            migrationBuilder.DropTable(
                name: "AdjuntosConsulta");

            migrationBuilder.DropTable(
                name: "FotosAnimal");

            migrationBuilder.DropIndex(
                name: "IX_Cuentas_TipoDocumento_NumeroDocumento",
                table: "Cuentas");

            migrationBuilder.Sql(
                "UPDATE `Cuentas` SET `TipoDocumento` = '' WHERE `TipoDocumento` IS NULL;");

            migrationBuilder.Sql(
                "UPDATE `Cuentas` SET `NumeroDocumento` = '' WHERE `NumeroDocumento` IS NULL;");

            migrationBuilder.AlterColumn<string>(
                name: "TipoDocumento",
                table: "Cuentas",
                type: "varchar(20)",
                maxLength: 20,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(20)",
                oldMaxLength: 20,
                oldNullable: true);

            migrationBuilder.AlterColumn<string>(
                name: "NumeroDocumento",
                table: "Cuentas",
                type: "varchar(30)",
                maxLength: 30,
                nullable: false,
                oldClrType: typeof(string),
                oldType: "varchar(30)",
                oldMaxLength: 30,
                oldNullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Cuentas_TipoDocumento_NumeroDocumento",
                table: "Cuentas",
                columns: new[] { "TipoDocumento", "NumeroDocumento" });
        }
    }
}
